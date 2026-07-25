'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Store, Clock, Users, Activity, Building2, QrCode, Download, Monitor } from 'lucide-react';
import Link from 'next/link';
import { QRCodeCanvas } from 'qrcode.react';

export default function DashboardPage() {
  const [outlets, setOutlets] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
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

      if (!profileData?.organization_id) {
        setOutlets([]);
        return;
      }

      if (profileData.role === 'superadmin') {
        const { data: outletData } = await supabase
          .from('outlets')
          .select('*')
          .eq('organization_id', profileData.organization_id);
        setOutlets(outletData || []);
      } else {
        const { data: userOutlets } = await supabase
          .from('user_outlets')
          .select('outlet_id')
          .eq('user_id', user.id);

        if (userOutlets && userOutlets.length > 0) {
          const outletIds = userOutlets.map(uo => uo.outlet_id);
          const { data: outletData } = await supabase
            .from('outlets')
            .select('*')
            .in('id', outletIds);
          setOutlets(outletData || []);
        } else {
          setOutlets([]);
        }
      }
    } catch (err) {
      console.error('[DASHBOARD][ERROR]', err);
      setError('Gagal memuat data dashboard');
    } finally {
      setLoading(false);
    }
  }

  function getQueueUrl(slug: string) {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/queue/take/${slug}`;
    }
    return `/queue/take/${slug}`;
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="rounded-full bg-red-50 p-4 mb-4">
          <Activity className="h-8 w-8 text-red-500" />
        </div>
        <p className="text-muted-foreground mb-4">{error}</p>
        <Button onClick={loadDashboard} variant="outline">Coba Lagi</Button>
      </div>
    );
  }

  const isSuperAdmin = profile?.role === 'superadmin';
  const outletName = outlets.length === 1 ? outlets[0].name : '';

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">
          {isSuperAdmin ? 'Dashboard' : outletName || 'Dashboard'}
        </h1>
        <p className="text-muted-foreground">
          {isSuperAdmin
            ? 'Overview semua outlet'
            : outletName
              ? `Selamat datang di ${outletName}`
              : 'Outlet Anda'}
        </p>
      </div>

      {/* Stats overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {isSuperAdmin ? 'Total Outlet' : 'Outlet'}
            </CardTitle>
            <Store className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{outlets.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Antrian Hari Ini</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">-</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Sedang Dilayani</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">-</p>
          </CardContent>
        </Card>
      </div>

      {/* If no outlets */}
      {outlets.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
          <div className="rounded-full bg-primary/10 p-6 mb-6">
            <Building2 className="h-12 w-12 text-primary" />
          </div>
          <h2 className="font-heading text-2xl font-bold text-foreground mb-2">
            {isSuperAdmin
              ? 'Selamat Datang di WEBGENZ ANTRIAN!'
              : 'Belum Ada Outlet'}
          </h2>
          <p className="text-muted-foreground mb-8 max-w-md text-center">
            {isSuperAdmin
              ? 'Mulai dengan membuat outlet pertama Anda.'
              : 'Hubungi Super Admin untuk mendapatkan akses outlet.'}
          </p>
          {isSuperAdmin && (
            <Link href="/dashboard/outlets">
              <Button variant="accent" size="lg">Buat Outlet Pertama</Button>
            </Link>
          )}
        </div>
      )}

      {/* Outlets list */}
      {outlets.length > 0 && (
        <>
          {!isSuperAdmin && outlets.length === 1 ? (
            // Admin outlet dengan 1 outlet
            <div>
              {/* Header outlet */}
              <div className="bg-primary/5 border border-primary/10 rounded-2xl p-6 mb-6">
                <div className="flex items-center gap-4">
                  <div
                    className="flex h-16 w-16 items-center justify-center rounded-xl text-white font-bold text-2xl"
                    style={{ backgroundColor: outlets[0].custom_color || '#0e3d43' }}
                  >
                    {outlets[0].name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="font-heading text-xl font-bold text-foreground">{outlets[0].name}</h2>
                    <p className="text-muted-foreground text-sm">{outlets[0].address || 'Tidak ada alamat'}</p>
                    {outlets[0].open_time && (
                      <p className="text-xs text-muted-foreground mt-1">
                        🕐 {outlets[0].open_time} - {outlets[0].close_time}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* QR Code */}
              <Card className="mb-6 border-accent/20">
                <CardContent className="p-5">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-white rounded-xl border shrink-0">
                      <QRCodeCanvas value={getQueueUrl(outlets[0].slug)} size={100} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground text-sm">QR Code Antrian</h3>
                      <p className="text-xs text-muted-foreground mt-0.5 break-all">{getQueueUrl(outlets[0].slug)}</p>
                      <div className="flex gap-2 mt-2">
                        <Button
                          variant="accent"
                          size="sm"
                          onClick={() => {
                            const canvas = document.querySelector('canvas');
                            if (canvas) {
                              const link = document.createElement('a');
                              link.download = `qr-${outlets[0].slug}.png`;
                              link.href = canvas.toDataURL('image/png');
                              link.click();
                            }
                          }}
                        >
                          <Download className="h-3 w-3 mr-1" /> Download QR
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            navigator.clipboard.writeText(getQueueUrl(outlets[0].slug));
                          }}
                        >
                          Salin Link
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Menu cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Link href={`/dashboard/${outlets[0].id}/queue`}>
                  <Card className="cursor-pointer hover:border-accent/50 hover:shadow-md transition-all h-full">
                    <CardContent className="p-5 text-center">
                      <div className="flex justify-center mb-3">
                        <div className="rounded-full bg-amber-50 p-3">
                          <Users className="h-6 w-6 text-amber-600" />
                        </div>
                      </div>
                      <h3 className="font-semibold text-foreground">Antrian</h3>
                      <p className="text-xs text-muted-foreground mt-1">Kelola antrian</p>
                    </CardContent>
                  </Card>
                </Link>
                <Link href={`/dashboard/${outlets[0].id}/services`}>
                  <Card className="cursor-pointer hover:border-accent/50 hover:shadow-md transition-all h-full">
                    <CardContent className="p-5 text-center">
                      <div className="flex justify-center mb-3">
                        <div className="rounded-full bg-blue-50 p-3">
                          <Store className="h-6 w-6 text-blue-600" />
                        </div>
                      </div>
                      <h3 className="font-semibold text-foreground">Layanan</h3>
                      <p className="text-xs text-muted-foreground mt-1">Atur layanan</p>
                    </CardContent>
                  </Card>
                </Link>
                <Link href={`/dashboard/${outlets[0].id}/reports`}>
                  <Card className="cursor-pointer hover:border-accent/50 hover:shadow-md transition-all h-full">
                    <CardContent className="p-5 text-center">
                      <div className="flex justify-center mb-3">
                        <div className="rounded-full bg-emerald-50 p-3">
                          <Activity className="h-6 w-6 text-emerald-600" />
                        </div>
                      </div>
                      <h3 className="font-semibold text-foreground">Laporan</h3>
                      <p className="text-xs text-muted-foreground mt-1">Lihat statistik</p>
                    </CardContent>
                  </Card>
                </Link>
                <Link href={`/queue/display/${outlets[0].slug}`} target="_blank">
                  <Card className="cursor-pointer hover:border-accent/50 hover:shadow-md transition-all h-full group">
                    <CardContent className="p-5 text-center">
                      <div className="flex justify-center mb-3">
                        <div className="rounded-full bg-purple-50 p-3 group-hover:bg-purple-100 transition-colors">
                          <Monitor className="h-6 w-6 text-purple-600" />
                        </div>
                      </div>
                      <h3 className="font-semibold text-foreground">Layar TV</h3>
                      <p className="text-xs text-muted-foreground mt-1">Tampilan display</p>
                    </CardContent>
                  </Card>
                </Link>
              </div>
            </div>
          ) : (
            // Super admin atau admin dengan banyak outlet — tampilkan grid
            <>
              <h2 className="font-heading text-lg font-semibold text-foreground mt-8">Outlet Anda</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {outlets.map((outlet) => (
                  <Link key={outlet.id} href={`/dashboard/${outlet.id}/queue`}>
                    <Card className="cursor-pointer hover:border-primary/50 transition-all duration-200 h-full">
                      <CardContent className="p-5">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-10 w-10 items-center justify-center rounded-lg text-white font-bold text-sm"
                            style={{ backgroundColor: outlet.custom_color || '#0e3d43' }}
                          >
                            {outlet.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <h3 className="font-semibold text-foreground">{outlet.name}</h3>
                            <p className="text-xs text-muted-foreground">{outlet.address || 'Tidak ada alamat'}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
