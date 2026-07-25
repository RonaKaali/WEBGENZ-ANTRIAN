-- ============================================================
-- FIX RLS: Admin outlet hanya lihat outlet yang ditugaskan
-- ============================================================
-- JALANKAN SEMUA SQL INI di Supabase SQL Editor
-- ============================================================

-- 1. Helper function: cek role user
CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER STABLE
AS $$
  SELECT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'superadmin');
$$;

-- 2. Policy user_outlets: user bisa lihat user_outlets miliknya sendiri
DROP POLICY IF EXISTS "user can view own user_outlets" ON user_outlets;
CREATE POLICY "user can view own user_outlets" ON user_outlets
  FOR SELECT USING (user_id = auth.uid());

-- 3. Policy outlets: superadmin lihat semua, admin outlet lihat yang ditugaskan via user_outlets
DROP POLICY IF EXISTS "users can view outlets" ON outlets;
DROP POLICY IF EXISTS "users can insert outlets" ON outlets;
DROP POLICY IF EXISTS "users can update outlets" ON outlets;
DROP POLICY IF EXISTS "users can delete outlets" ON outlets;
DROP POLICY IF EXISTS "member can view org outlets" ON outlets;
DROP POLICY IF EXISTS "member can insert org outlets" ON outlets;
DROP POLICY IF EXISTS "member can update org outlets" ON outlets;
DROP POLICY IF EXISTS "member can delete org outlets" ON outlets;

-- Superadmin: lihat semua outlet di organisasinya
CREATE POLICY "superadmin view outlets" ON outlets
  FOR SELECT USING (
    public.is_superadmin() AND organization_id = public.user_organization_id()
  );

-- Admin outlet: lihat hanya outlet yang ditugaskan
CREATE POLICY "admin view assigned outlets" ON outlets
  FOR SELECT USING (
    NOT public.is_superadmin()
    AND id IN (SELECT outlet_id FROM user_outlets WHERE user_id = auth.uid())
  );

-- Superadmin: insert/update/delete outlet
CREATE POLICY "superadmin insert outlets" ON outlets
  FOR INSERT WITH CHECK (
    public.is_superadmin() AND organization_id = public.user_organization_id()
  );

CREATE POLICY "superadmin update outlets" ON outlets
  FOR UPDATE USING (
    public.is_superadmin() AND organization_id = public.user_organization_id()
  );

CREATE POLICY "superadmin delete outlets" ON outlets
  FOR DELETE USING (
    public.is_superadmin() AND organization_id = public.user_organization_id()
  );

-- 4. Policy services: ikut outlet visibility
DROP POLICY IF EXISTS "users can view services" ON services;
DROP POLICY IF EXISTS "users can manage services" ON services;
DROP POLICY IF EXISTS "member can view org services" ON services;
DROP POLICY IF EXISTS "member can manage org services" ON services;

-- Superadmin: lihat services berdasarkan organization outlet
CREATE POLICY "superadmin view services" ON services
  FOR SELECT USING (
    public.is_superadmin()
    AND EXISTS (SELECT 1 FROM outlets WHERE outlets.id = services.outlet_id
                AND outlets.organization_id = public.user_organization_id())
  );

-- Admin outlet: lihat services dari outlet yang ditugaskan
CREATE POLICY "admin view assigned services" ON services
  FOR SELECT USING (
    NOT public.is_superadmin()
    AND EXISTS (SELECT 1 FROM user_outlets WHERE user_outlets.outlet_id = services.outlet_id AND user_outlets.user_id = auth.uid())
  );

-- Superadmin manage services
CREATE POLICY "superadmin manage services" ON services
  FOR ALL USING (
    public.is_superadmin()
    AND EXISTS (SELECT 1 FROM outlets WHERE outlets.id = services.outlet_id
                AND outlets.organization_id = public.user_organization_id())
  );

-- Admin outlet manage services (hanya jika ditugaskan ke outlet itu)
CREATE POLICY "admin manage assigned services" ON services
  FOR ALL USING (
    NOT public.is_superadmin()
    AND EXISTS (SELECT 1 FROM user_outlets WHERE user_outlets.outlet_id = services.outlet_id AND user_outlets.user_id = auth.uid())
  );

-- 5. Policy queues: update hanya oleh admin yang ditugaskan ke outlet itu
DROP POLICY IF EXISTS "member can update org queues" ON queues;
DROP POLICY IF EXISTS "member can update queues" ON queues;

CREATE POLICY "member can update assigned queues" ON queues
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM user_outlets WHERE user_outlets.outlet_id = queues.outlet_id AND user_outlets.user_id = auth.uid())
    OR public.is_superadmin()
  );

-- 6. Profile: Superadmin bisa lihat semua profil di organisasinya
DROP POLICY IF EXISTS "user can view own profile" ON profiles;
CREATE POLICY "user can view own profile" ON profiles
  FOR SELECT USING (
    id = auth.uid()
    OR (public.is_superadmin() AND organization_id = public.user_organization_id())
  );

-- Test: lihat profil + user_outlets
SELECT id, email, name, role, organization_id FROM profiles;
SELECT * FROM user_outlets LIMIT 10;
