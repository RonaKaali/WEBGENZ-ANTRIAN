-- ============================================================
-- WEBGENZ ANTRIAN — Supabase Schema Migration v1
-- ============================================================
-- Jalankan SQL ini di Supabase SQL Editor
-- Urutan: 1. Jalankan semua CREATE TABLE
--          2. Jalankan trigger handle_new_user()
--          3. Jalankan RLS policies
-- ============================================================

-- 1. TABLES
-- ============================================================

-- Organizations (tenant)
CREATE TABLE organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  logo text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Profiles: 1-1 dengan auth.users, id WAJIB sama dengan auth.users.id
CREATE TABLE profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  name text NOT NULL,
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('superadmin', 'admin')),
  organization_id uuid REFERENCES organizations(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Outlets
CREATE TABLE outlets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  address text,
  phone text,
  open_time text,
  close_time text,
  qr_code_url text,
  custom_color text DEFAULT '#0e3d43',
  custom_logo text,
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Relasi admin outlet (many-to-many)
CREATE TABLE user_outlets (
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  outlet_id uuid REFERENCES outlets(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, outlet_id)
);

-- Services
CREATE TABLE services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  prefix text NOT NULL,
  outlet_id uuid NOT NULL REFERENCES outlets(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

-- Queues
CREATE TABLE queues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  queue_number int NOT NULL,
  display_number text NOT NULL,
  customer_name text,
  phone_number text,
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting','called','skipped','completed','noshow')),
  called_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  service_id uuid NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  outlet_id uuid NOT NULL REFERENCES outlets(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX idx_queues_outlet_status ON queues(outlet_id, status);
CREATE INDEX idx_queues_created_at ON queues(created_at);
CREATE INDEX idx_outlets_slug ON outlets(slug);
CREATE INDEX idx_organizations_slug ON organizations(slug);

-- 2. TRIGGER: Auto-create profile on signup
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'name', SPLIT_PART(NEW.email, '@', 1)),
    'admin'
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 3. RLS POLICIES
-- ============================================================

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE outlets ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_outlets ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE queues ENABLE ROW LEVEL SECURITY;

-- Helper function: cek organization user
CREATE OR REPLACE FUNCTION public.user_organization_id()
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER STABLE
AS $$
  SELECT organization_id FROM profiles WHERE id = auth.uid();
$$;

-- profiles: user bisa lihat & update profile sendiri
CREATE POLICY "user can view own profile" ON profiles
  FOR SELECT USING (id = auth.uid());
CREATE POLICY "user can update own profile" ON profiles
  FOR UPDATE USING (id = auth.uid());

-- organizations: member bisa lihat organization sendiri
CREATE POLICY "member can view own organization" ON organizations
  FOR SELECT USING (id = public.user_organization_id());

-- outlets: member organization bisa CRUD
CREATE POLICY "member can view org outlets" ON outlets
  FOR SELECT USING (organization_id = public.user_organization_id());
CREATE POLICY "member can insert org outlets" ON outlets
  FOR INSERT WITH CHECK (organization_id = public.user_organization_id());
CREATE POLICY "member can update org outlets" ON outlets
  FOR UPDATE USING (organization_id = public.user_organization_id());
CREATE POLICY "member can delete org outlets" ON outlets
  FOR DELETE USING (organization_id = public.user_organization_id());

-- services: member organization bisa manage
CREATE POLICY "member can view org services" ON services
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM outlets WHERE outlets.id = services.outlet_id
            AND outlets.organization_id = public.user_organization_id())
  );
CREATE POLICY "member can manage org services" ON services
  FOR ALL USING (
    EXISTS (SELECT 1 FROM outlets WHERE outlets.id = services.outlet_id
            AND outlets.organization_id = public.user_organization_id())
  );

-- queues: PUBLIC bisa INSERT & SELECT; member bisa UPDATE
CREATE POLICY "public can insert queue" ON queues
  FOR INSERT WITH CHECK (true);
CREATE POLICY "public can view queue status" ON queues
  FOR SELECT USING (true);
CREATE POLICY "member can update org queues" ON queues
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM outlets WHERE outlets.id = queues.outlet_id
            AND outlets.organization_id = public.user_organization_id())
  );

-- 4. REALTIME
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE queues;
ALTER PUBLICATION supabase_realtime ADD TABLE outlets;
