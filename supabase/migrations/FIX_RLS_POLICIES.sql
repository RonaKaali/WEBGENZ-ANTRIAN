-- ============================================================
-- FIX RLS: Izinkan user membuat organisasi & outlet
-- ============================================================
-- JALANKAN SEMUA SQL INI di Supabase SQL Editor
-- ============================================================

-- 1. Hapus policy lama yang terlalu strict
DROP POLICY IF EXISTS "member can view own organization" ON organizations;
DROP POLICY IF EXISTS "member can insert org outlets" ON outlets;
DROP POLICY IF EXISTS "member can view org outlets" ON outlets;
DROP POLICY IF EXISTS "member can update org outlets" ON outlets;
DROP POLICY IF EXISTS "member can delete org outlets" ON outlets;

-- 2. Buat policy baru: user bisa INSERT organization (untuk daftar pertama)
CREATE POLICY "users can insert organizations" ON organizations
  FOR INSERT WITH CHECK (true);

CREATE POLICY "users can view organizations" ON organizations
  FOR SELECT USING (
    id = public.user_organization_id()
    OR id IN (
      SELECT organization_id FROM profiles WHERE id = auth.uid()
    )
  );

-- 3. Buat function untuk update organization_id di profile
CREATE OR REPLACE FUNCTION public.join_organization(org_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE profiles
  SET organization_id = org_id
  WHERE id = auth.uid();
END;
$$;

-- 4. Policy outlets: izinkan SELECT & INSERT berdasarkan profile.organization_id
CREATE POLICY "users can view outlets" ON outlets
  FOR SELECT USING (
    organization_id = public.user_organization_id()
  );

CREATE POLICY "users can insert outlets" ON outlets
  FOR INSERT WITH CHECK (
    organization_id = public.user_organization_id()
  );

CREATE POLICY "users can update outlets" ON outlets
  FOR UPDATE USING (
    organization_id = public.user_organization_id()
  );

CREATE POLICY "users can delete outlets" ON outlets
  FOR DELETE USING (
    organization_id = public.user_organization_id()
  );

-- 5. Policy services: perbaiki
DROP POLICY IF EXISTS "member can view org services" ON services;
DROP POLICY IF EXISTS "member can manage org services" ON services;

CREATE POLICY "users can view services" ON services
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM outlets WHERE outlets.id = services.outlet_id
            AND outlets.organization_id = public.user_organization_id())
  );

CREATE POLICY "users can manage services" ON services
  FOR ALL USING (
    EXISTS (SELECT 1 FROM outlets WHERE outlets.id = services.outlet_id
            AND outlets.organization_id = public.user_organization_id())
  );

-- 6. Test: lihat profile admin
SELECT id, email, name, role, organization_id FROM profiles;
