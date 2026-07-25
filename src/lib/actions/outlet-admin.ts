'use server';

import { createAdminClient } from '@/lib/supabase/admin';

export async function createOutletWithAdmin(formData: FormData) {
  const accessToken = formData.get('access_token') as string;
  const adminClient = createAdminClient();

  if (!accessToken) {
    return { error: 'Sesi tidak ditemukan, silakan login ulang' };
  }

  // Verifikasi user via token
  const { data: { user }, error: userError } = await adminClient.auth.getUser(accessToken);
  if (userError || !user) {
    return { error: 'Tidak terautentikasi, silakan login ulang' };
  }

  // Get current user profile — pake admin client biar bypass RLS
  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (profileError || !profile) {
    return { error: 'Profil tidak ditemukan' };
  }

  if (!profile.organization_id) {
    return { error: 'Anda belum memiliki organisasi' };
  }

  const name = formData.get('name') as string;
  const address = formData.get('address') as string;
  const phone = formData.get('phone') as string;
  const open_time = formData.get('open_time') as string;
  const close_time = formData.get('close_time') as string;
  const adminEmail = formData.get('admin_email') as string;
  const adminPassword = formData.get('admin_password') as string;

  if (!name || !adminEmail || !adminPassword) {
    return { error: 'Nama outlet, email admin, dan password wajib diisi' };
  }

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now();

  try {
    // 1. Buat outlet
    const { data: outlet, error: outletError } = await adminClient
      .from('outlets')
      .insert({
        name,
        slug,
        address,
        phone,
        open_time,
        close_time,
        organization_id: profile.organization_id,
      })
      .select()
      .single();

    if (outletError) throw new Error(`Gagal buat outlet: ${outletError.message}`);

    // 2. Buat akun auth untuk admin outlet
    const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: { name: `Admin ${name}` },
    });

    if (authError) throw new Error(`Gagal buat akun: ${authError.message}`);

    // 3. Update profile admin outlet
    const { error: updateProfileError } = await adminClient
      .from('profiles')
      .update({
        organization_id: profile.organization_id,
        role: 'admin',
      })
      .eq('id', authData.user.id);

    if (updateProfileError) throw new Error(`Gagal update profil: ${updateProfileError.message}`);

    // 4. Link user ke outlet
    const { error: userOutletError } = await adminClient
      .from('user_outlets')
      .insert({
        user_id: authData.user.id,
        outlet_id: outlet.id,
      });

    if (userOutletError) throw new Error(`Gagal link outlet: ${userOutletError.message}`);

    return { success: true, outlet };
  } catch (err: any) {
    console.error('[CREATE_OUTLET_ADMIN]', err);
    return { error: err.message || 'Gagal membuat outlet & admin' };
  }
}
