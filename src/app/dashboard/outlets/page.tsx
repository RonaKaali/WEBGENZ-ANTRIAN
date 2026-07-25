'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Plus, Store, QrCode, Download, Pencil, Trash2, X, UserPlus, Copy, Check } from 'lucide-react';
import Link from 'next/link';
import { QRCodeCanvas } from 'qrcode.react';
import { createOutletWithAdmin } from '@/lib/actions/outlet-admin';

export default function OutletsPage() {
  const [outlets, setOutlets] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingOutlet, setEditingOutlet] = useState<any>(null);
  const [form, setForm] = useState({ name: '', address: '', phone: '', open_time: '08:00', close_time: '21:00' });
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [qrOutlet, setQrOutlet] = useState<any>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => { loadOutlets(); }, []);

  async function loadOutlets() {
    try {
      setLoading(true);
      setError(null);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      setProfile(profileData);

      if (profileData?.organization_id) {
        const { data, error: fetchError } = await supabase
          .from('outlets')
          .select('*')
          .eq('organization_id', profileData.organization_id)
          .order('name');

        if (fetchError) throw fetchError;
        setOutlets(data || []);
      } else {
        setOutlets([]);
      }
    } catch (err: any) {
      console.error('[OUTLETS][ERROR]', err);
      setError(err.message || 'Gagal memuat outlet');
    } finally {
      setLoading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (editingOutlet) {
      // Edit biasa
      try {
        setSaving(true);
        const { error: updateError } = await supabase
          .from('outlets')
          .update({ name: form.name, address: form.address, phone: form.phone, open_time: form.open_time, close_time: form.close_time })
          .eq('id', editingOutlet.id);

        if (updateError) throw updateError;
        setShowForm(false);
        setEditingOutlet(null);
        setForm({ name: '', address: '', phone: '', open_time: '08:00', close_time: '21:00' });
        loadOutlets();
      } catch (err: any) {
        setError(err.message || 'Gagal menyimpan outlet');
      } finally {
        setSaving(false);
      }
    } else {
      // Baru + buat admin — get session token first
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setError('Sesi habis, silakan login ulang');
        setSaving(false);
        return;
      }

      const formData = new FormData();
      formData.set('name', form.name);
      formData.set('address', form.address);
      formData.set('phone', form.phone);
      formData.set('open_time', form.open_time);
      formData.set('close_time', form.close_time);
      formData.set('admin_email', adminEmail);
      formData.set('admin_password', adminPassword);
      formData.set('access_token', session.access_token);

      setSaving(true);
      const result = await createOutletWithAdmin(formData);

      if (result?.error) {
        setError(result.error);
        setSaving(false);
        return;
      }

      setSuccess(`Outlet "${form.name}" berhasil dibuat! Admin: ${adminEmail}`);
      setShowForm(false);
      setForm({ name: '', address: '', phone: '', open_time: '08:00', close_time: '21:00' });
      setAdminEmail('');
      setAdminPassword('');
      setSaving(false);
      loadOutlets();
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Hapus outlet ini? Data antrian akan ikut terhapus.')) return;
    try {
      const { error } = await supabase.from('outlets').delete().eq('id', id);
      if (error) throw error;
      loadOutlets();
    } catch (err: any) {
      setError(err.message || 'Gagal menghapus outlet');
    }
  }

  function startEdit(outlet: any) {
    setEditingOutlet(outlet);
    setForm({ name: outlet.name, address: outlet.address || '', phone: outlet.phone || '', open_time: outlet.open_time || '08:00', close_time: outlet.close_time || '21:00' });
    setShowForm(true);
  }

  function getQueueUrl(slug: string) {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/queue/take/${slug}`;
    }
    return `/queue/take/${slug}`;
  }

  function copyToClipboard(text: string, id: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  const isSuperAdmin = profile?.role === 'superadmin';

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">Outlet</h1>
          <p className="text-muted-foreground">{isSuperAdmin ? 'Kelola outlet & admin' : 'Outlet Anda'}</p>
        </div>
        <Button onClick={() => { setShowForm(!showForm); setEditingOutlet(null); setForm({ name: '', address: '', phone: '', open_time: '08:00', close_time: '21:00' }); }} variant="accent">
          <Plus className="h-4 w-4 mr-2" /> Tambah Outlet
        </Button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-600">{error}</div>
      )}
      {success && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-700">{success}</div>
      )}

      {showForm && (
        <Card className="animate-fade-in border-accent/30">
          <CardHeader>
            <CardTitle>{editingOutlet ? 'Edit Outlet' : 'Outlet Baru'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input id="name" label="Nama Outlet" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Mis: BarberShop Makassar" required />
                <Input id="phone" label="No. Telepon" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="0812..." />
                <Input id="open_time" label="Jam Buka" type="time" value={form.open_time} onChange={e => setForm({ ...form, open_time: e.target.value })} />
                <Input id="close_time" label="Jam Tutup" type="time" value={form.close_time} onChange={e => setForm({ ...form, close_time: e.target.value })} />
              </div>
              <Input id="address" label="Alamat" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Jl. Contoh No. 123" />

              {/* Admin Account Fields — hanya saat buat baru */}
              {!editingOutlet && isSuperAdmin && (
                <>
                  <div className="border-t pt-4">
                    <div className="flex items-center gap-2 mb-3">
                      <UserPlus className="h-4 w-4 text-accent" />
                      <p className="font-medium text-sm text-foreground">Akun Admin Outlet</p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input id="admin_email" label="Email Admin" value={adminEmail} onChange={e => setAdminEmail(e.target.value)} type="email" placeholder="admin@outlet.com" required />
                      <Input id="admin_password" label="Password Admin" value={adminPassword} onChange={e => setAdminPassword(e.target.value)} type="password" placeholder="Min 6 karakter" required minLength={6} />
                    </div>
                  </div>
                </>
              )}

              <div className="flex gap-3">
                <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : editingOutlet ? 'Simpan' : 'Buat Outlet & Admin'}</Button>
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditingOutlet(null); }}>Batal</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {outlets.length === 0 && !showForm && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="rounded-full bg-primary/10 p-6 mb-4">
            <Store className="h-12 w-12 text-primary" />
          </div>
          <h3 className="font-heading text-lg font-semibold">Belum ada outlet</h3>
          <p className="text-muted-foreground mt-2">Buat outlet pertama Anda untuk mulai menggunakan WEBGENZ ANTRIAN</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {outlets.map((outlet) => (
          <Card key={outlet.id} className="group hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-xl text-white font-bold text-lg"
                    style={{ backgroundColor: outlet.custom_color || '#0e3d43' }}
                  >
                    {outlet.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{outlet.name}</h3>
                    <p className="text-xs text-muted-foreground">{outlet.address || 'Tidak ada alamat'}</p>
                    <div className="flex gap-2 mt-1">
                      {outlet.open_time && <Badge variant="outline">{outlet.open_time} - {outlet.close_time}</Badge>}
                    </div>
                  </div>
                </div>
                {isSuperAdmin && (
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="sm" onClick={() => startEdit(outlet)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(outlet.id)} className="text-red-500 hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={`/dashboard/${outlet.id}/queue`}>
                  <Button variant="default" size="sm">Antrian</Button>
                </Link>
                <Link href={`/dashboard/${outlet.id}/services`}>
                  <Button variant="outline" size="sm">Layanan</Button>
                </Link>
                <Link href={`/dashboard/${outlet.id}/reports`}>
                  <Button variant="outline" size="sm">Laporan</Button>
                </Link>
                <Link href={`/queue/display/${outlet.slug}`} target="_blank">
                  <Button variant="outline" size="sm">Layar TV</Button>
                </Link>
                <Button variant="outline" size="sm" onClick={() => setQrOutlet(outlet)}>
                  <QrCode className="h-3 w-3 mr-1" /> QR
                </Button>
                <Button variant="ghost" size="sm" onClick={() => copyToClipboard(getQueueUrl(outlet.slug), outlet.id)} title="Salin link">
                  {copiedId === outlet.id ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* QR Code Modal */}
      {qrOutlet && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setQrOutlet(null)}
        >
          <div
            className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl animate-scale-in"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-semibold text-lg text-foreground">QR Code Antrian</h3>
              <button onClick={() => setQrOutlet(null)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex justify-center mb-4">
              <div className="p-4 bg-white rounded-xl border">
                <QRCodeCanvas value={getQueueUrl(qrOutlet.slug)} size={200} />
              </div>
            </div>

            <p className="text-center font-medium text-foreground mb-1">{qrOutlet.name}</p>
            <p className="text-center text-xs text-muted-foreground mb-4 break-all">{getQueueUrl(qrOutlet.slug)}</p>

            <Button
              variant="accent"
              className="w-full"
              onClick={() => {
                const canvas = document.querySelector('canvas');
                if (canvas) {
                  const link = document.createElement('a');
                  link.download = `qr-${qrOutlet.slug}.png`;
                  link.href = canvas.toDataURL('image/png');
                  link.click();
                }
              }}
            >
              <Download className="h-4 w-4 mr-2" /> Download QR
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
