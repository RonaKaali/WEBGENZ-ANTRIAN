-- ============================================================
-- TAMBAH KOLOM: Jam Buka & Hari Operasional ke Organizations
-- ============================================================
-- JALANKAN SEMUA SQL INI di Supabase SQL Editor
-- ============================================================

-- 1. Tambah kolom ke organizations
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS open_time text DEFAULT '08:00';
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS close_time text DEFAULT '21:00';
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS open_days text DEFAULT 'Senin - Sabtu';

-- 2. Policy UPDATE untuk organizations (anggota organisasi bisa update)
DROP POLICY IF EXISTS "users can update organizations" ON organizations;
CREATE POLICY "users can update organizations" ON organizations
  FOR UPDATE USING (
    id = public.user_organization_id()
  );

-- 3. Cek hasil
SELECT id, name, slug, open_time, close_time, open_days FROM organizations;
