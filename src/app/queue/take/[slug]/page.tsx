'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { createQueue, getOutletBySlug, getOutletServices, getQueueStats } from '@/lib/queue-service';
import { ArrowRight, CheckCircle2, Clock, Store, Users } from 'lucide-react';
import { useParams } from 'next/navigation';

export default function TakeQueuePage() {
  const params = useParams();
  const slug = params.slug as string;
  const [outlet, setOutlet] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [stats, setStats] = useState({ waiting: 0, called: 0, completed: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedService, setSelectedService] = useState<string>('');
  const [customerName, setCustomerName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, [slug]);

  async function loadData() {
    try {
      setLoading(true);
      setError(null);
      const outletData = await getOutletBySlug(slug);
      if (!outletData) {
        setError('Outlet tidak ditemukan');
        return;
      }
      setOutlet(outletData);
      setSelectedService('');

      const serviceData = await getOutletServices(outletData.id);
      setServices(serviceData);

      const statsData = await getQueueStats(outletData.id);
      setStats(statsData);
    } catch (err: any) {
      console.error('[QUEUE][ERROR]', err);
      setError('Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedService || !outlet) return;
    try {
      setSubmitting(true);
      setError(null);
      const data = await createQueue(outlet.id, selectedService, customerName || undefined);
      setResult(data);
    } catch (err: any) {
      console.error('[QUEUE][ERROR]', err);
      setError(err.message || 'Gagal ambil antrian');
    } finally {
      setSubmitting(false);
    }
  }

  // Color based on outlet custom_color
  const primaryColor = outlet?.custom_color || '#0e3d43';

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-primary/5 flex items-center justify-center p-4">
        <Skeleton className="h-96 w-full max-w-md rounded-2xl" />
      </div>
    );
  }

  if (error && !outlet) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <Store className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h2 className="font-heading text-xl font-bold text-foreground mb-2">Outlet Tidak Ditemukan</h2>
          <p className="text-muted-foreground">Pastikan link QR yang anda scan benar.</p>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-primary/5 flex items-center justify-center p-4">
        <Card className="w-full max-w-md animate-scale-in text-center">
          <CardContent className="p-8">
            <div className="flex justify-center mb-6">
              <div className="rounded-full bg-emerald-50 p-4">
                <CheckCircle2 className="h-12 w-12 text-emerald-500" />
              </div>
            </div>
            <p className="text-muted-foreground mb-2">Nomor Antrian Anda</p>
            <p className="font-heading text-6xl font-extrabold text-foreground mb-2" style={{ color: primaryColor }}>
              {result.display_number}
            </p>
            <p className="text-sm text-muted-foreground mb-6">
              {result.services?.name || 'Layanan'}
              {customerName && ` — ${customerName}`}
            </p>
            <div className="bg-surface-hover rounded-lg p-4 mb-6">
              <p className="text-sm font-medium text-foreground">Estimasi Waktu Tunggu</p>
              <p className="text-2xl font-bold text-accent">{stats.waiting * 5} menit</p>
            </div>
            <Button
              onClick={() => { setResult(null); setCustomerName(''); loadData(); }}
              variant="outline"
              className="w-full"
              style={{ borderColor: primaryColor, color: primaryColor }}
            >
              Ambil Lagi
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-primary/5">
      {/* Header */}
      <div className="p-6 pb-4" style={{ backgroundColor: primaryColor }}>
        <div className="max-w-md mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 text-white font-heading font-bold text-xl">
              {outlet?.name?.charAt(0) || 'O'}
            </div>
            <div>
              <h1 className="font-heading text-xl font-bold text-white">{outlet?.name}</h1>
              <p className="text-white/70 text-sm">{outlet?.organizations?.name}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Badge variant="accent">{stats.waiting} Menunggu</Badge>
            <Badge variant="default">{stats.completed} Selesai</Badge>
          </div>
        </div>
      </div>

      <div className="p-6 max-w-md mx-auto">
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-600 mb-4">{error}</div>
        )}

        <div className="mb-6">
          <h2 className="font-heading text-lg font-semibold text-foreground mb-1">Ambil Antrian</h2>
          <p className="text-sm text-muted-foreground">Pilih layanan yang Anda butuhkan</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            {services.map((service) => (
              <button
                key={service.id}
                type="button"
                onClick={() => setSelectedService(service.id)}
                className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 ${
                  selectedService === service.id
                    ? 'border-accent bg-accent/5 shadow-sm'
                    : 'border-border bg-white hover:border-primary/30'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 font-heading font-bold text-sm" style={{ color: primaryColor }}>
                      {service.prefix}
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{service.name}</p>
                      <p className="text-xs text-muted-foreground">Nomor {service.prefix}001, {service.prefix}002...</p>
                    </div>
                  </div>
                  {selectedService === service.id && (
                    <CheckCircle2 className="h-5 w-5 text-accent" />
                  )}
                </div>
              </button>
            ))}
            {services.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <p>Belum ada layanan tersedia</p>
              </div>
            )}
          </div>

          <Input
            id="name"
            label="Nama (opsional)"
            value={customerName}
            onChange={e => setCustomerName(e.target.value)}
            placeholder="Masukkan nama Anda"
          />

          <Button
            type="submit"
            disabled={!selectedService || submitting}
            className="w-full"
            style={{ backgroundColor: primaryColor }}
          >
            {submitting ? 'Memproses...' : 'Ambil Antrian'}
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </form>

        <div className="mt-6 text-center text-xs text-muted-foreground">
          <Clock className="h-3 w-3 inline mr-1" />
          Estimasi tunggu: {stats.waiting * 5} menit ({stats.waiting} antrian di depan)
        </div>
      </div>
    </div>
  );
}
