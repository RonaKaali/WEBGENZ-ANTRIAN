-- ============================================================
-- FIX 2: Set organization_id untuk admin + insert org pertama
-- ============================================================
-- JALANKAN SQL INI SETELAH FIX_RLS_POLICIES.sql
-- ============================================================

-- 1. Buat organization default untuk admin
INSERT INTO organizations (id, name, slug)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Organisasi Saya',
  'organisasi-saya'
)
ON CONFLICT (slug) DO NOTHING;

-- 2. Update profile admin@webgenz.com dengan organization_id
UPDATE profiles
SET organization_id = '00000000-0000-0000-0000-000000000001',
    role = 'superadmin'
WHERE email = 'admin@webgenz.com';

-- 3. Update profile admin@gmail.com juga (kalo ada)
UPDATE profiles
SET organization_id = '00000000-0000-0000-0000-000000000001',
    role = 'superadmin'
WHERE email = 'admin@gmail.com';

-- 4. Cek hasilnya
SELECT id, email, name, role, organization_id FROM profiles;
