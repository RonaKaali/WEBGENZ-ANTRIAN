'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { User, Shield, Clock, CalendarDays } from 'lucide-react';

const DAY_OPTIONS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export default function SettingsPage() {
  const [profile, setProfile] = useState<any>(null);
  const [organization, setOrganization] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [orgOpenTime, setOrgOpenTime] = useState('08:00');
  const [orgCloseTime, setOrgCloseTime] = useState('21:00');
  const [orgOpenDays, setOrgOpenDays] = useState<string[]>(['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']);
  const supabase = createClient();

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    try {
      setLoading(true);
      setError(null);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*, organizations(*)')
        .eq('id', user.id)
        .single();

      if (profileData) {
        setProfile(profileData);
        setName(profileData.name);

        const org = profileData.organizations;
        if (org) {
          setOrganization(org);
          setOrgOpenTime(org.open_time || '08:00');
          setOrgCloseTime(org.close_time || '21:00');
          setOrgOpenDays(org.open_days ? org.open_days.split(' - ') : ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']);
        }
      }
    } catch (err: any) {
      console.error('[SETTINGS][ERROR]', err);
      setError('Gagal memuat profil');
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateProfile(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('profiles')
        .update({ name })
        .eq('id', user.id);

      if (error) throw error;
    } catch (err: any) {
      console.error('[SETTINGS][ERROR]', err);
      setError(err.message || 'Gagal memperbarui profil');
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateOrganization(e: React.FormEvent) {
    e.preventDefault();
    if (!organization) return;
    try {
      setSaving(true);
      setError(null);

      const { error } = await supabase
        .from('organizations')
        .update({
          open_time: orgOpenTime,
          close_time: orgCloseTime,
          open_days: orgOpenDays.join(' - '),
        })
        .eq('id', organization.id);

      if (error) throw error;
    } catch (err: any) {
      console.error('[SETTINGS][ERROR]', err);
      setError(err.message || 'Gagal memperbarui organisasi');
    } finally {
      setSaving(false);
    }
  }

  function toggleDay(day: string) {
    setOrgOpenDays(prev =>
      prev.includes(day)
        ? prev.filter(d => d !== day)
        : [...prev, day]
    );
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const newPassword = (form.elements.namedItem('newPassword') as HTMLInputElement).value;

    try {
      setSaving(true);
      setError(null);
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      alert('Password berhasil diubah!');
      form.reset();
    } catch (err: any) {
      console.error('[SETTINGS][ERROR]', err);
      setError(err.message || 'Gagal mengubah password');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="font-heading text-2xl font-bold text-foreground">Pengaturan</h1>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-600">{error}</div>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            <CardTitle>Profil</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpdateProfile} className="space-y-4 max-w-md">
            <Input
              id="email"
              label="Email"
              value={profile?.email || ''}
              disabled
            />
            <Input
              id="name"
              label="Nama"
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />
            <Input
              id="role"
              label="Role"
              value={profile?.role === 'superadmin' ? 'Super Admin' : 'Admin'}
              disabled
            />
            <Button type="submit" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Profil'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {organization && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              <CardTitle>Atur Jadwal</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdateOrganization} className="space-y-4 max-w-md">

              {/* Jam Buka */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    <Clock className="h-3.5 w-3.5 inline mr-1" />
                    Jam Buka
                  </label>
                  <input
                    type="time"
                    value={orgOpenTime}
                    onChange={e => setOrgOpenTime(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    <Clock className="h-3.5 w-3.5 inline mr-1" />
                    Jam Tutup
                  </label>
                  <input
                    type="time"
                    value={orgCloseTime}
                    onChange={e => setOrgCloseTime(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/50"
                  />
                </div>
              </div>

              {/* Hari Operasional */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  <CalendarDays className="h-3.5 w-3.5 inline mr-1" />
                  Hari Operasional
                </label>
                <div className="flex flex-wrap gap-2">
                  {DAY_OPTIONS.map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                        orgOpenDays.includes(day)
                          ? 'bg-primary text-white shadow-sm'
                          : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Klik untuk memilih / membatalkan
                </p>
              </div>

              <Button type="submit" disabled={saving}>
                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Ubah Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
            <Input
              id="newPassword"
              name="newPassword"
              type="password"
              label="Password Baru"
              placeholder="Minimal 6 karakter"
              required
              minLength={6}
            />
            <Button type="submit" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Ubah Password'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
