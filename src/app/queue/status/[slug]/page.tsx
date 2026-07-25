'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Clock, Users, Phone } from 'lucide-react';
import { useParams } from 'next/navigation';

export default function QueueStatusPage() {
  const params = useParams();
  const slug = params.slug as string;
  const [outlet, setOutlet] = useState<any>(null);
  const [queues, setQueues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const { data: outletData } = await supabase
        .from('outlets')
        .select('*')
        .eq('slug', slug)
        .single();
      setOutlet(outletData);

      if (outletData) {
        const today = new Date().toISOString().split('T')[0];
        const { data } = await supabase
          .from('queues')
          .select('*, services(name, prefix)')
          .eq('outlet_id', outletData.id)
          .gte('created_at', today)
          .in('status', ['waiting', 'called'])
          .order('created_at', { ascending: true });

        setQueues(data || []);
      }
      setLoading(false);
    } catch (err) {
      console.error('[QUEUE][ERROR]', err);
      setError('Gagal memuat data antrian');
      setLoading(false);
    }
  }, [slug, supabase]);

  useEffect(() => {
    loadData();

    // Real-time subscription
    if (outlet?.id) {
      const channel = supabase
        .channel(`status-${outlet.id}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'queues',
            filter: `outlet_id=eq.${outlet.id}`,
          },
          () => loadData()
        )
        .subscribe();

      return () => { supabase.removeChannel(channel); };
    }
  }, [outlet?.id, loadData, supabase]);

  const called = queues.filter(q => q.status === 'called');
  const waiting = queues.filter(q => q.status === 'waiting');
  const current = called[0] || null;
  const nextUp = waiting.length > 0 ? waiting[0] : null;

  const primaryColor = outlet?.custom_color || '#0e3d43';

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-lg space-y-4">
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!outlet) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <h2 className="font-heading text-xl font-bold text-foreground">Outlet Tidak Ditemukan</h2>
          <p className="text-muted-foreground mt-2">Periksa kembali link antrian Anda.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-primary/5">
      {/* Header */}
      <div className="p-6 pb-8 text-white" style={{ backgroundColor: primaryColor }}>
        <div className="max-w-lg mx-auto text-center">
          <h1 className="font-heading text-2xl font-bold mb-1">{outlet.name}</h1>
          <p className="text-white/70 text-sm">Status Antrian Real-time</p>
        </div>
      </div>

      <div className="max-w-lg mx-auto p-6 -mt-6 space-y-4">
        {/* Currently Serving */}
        {current && (
          <div className="animate-scale-in bg-white rounded-2xl p-6 shadow-lg border border-blue-100 text-center">
            <p className="text-sm font-medium text-blue-600 mb-2">Sedang Dilayani</p>
            <p className="font-heading text-6xl font-extrabold text-foreground mb-2" style={{ color: primaryColor }}>
              {current.display_number}
            </p>
            <p className="text-sm text-muted-foreground">
              {current.services?.name}
              {current.customer_name && ` — ${current.customer_name}`}
            </p>
          </div>
        )}

        {/* Next Up */}
        {nextUp && (
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50">
                  <Phone className="h-6 w-6 text-amber-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Selanjutnya</p>
                  <p className="font-heading text-2xl font-bold text-foreground">{nextUp.display_number}</p>
                </div>
              </div>
              <Badge variant="warning">{waiting.length} antrian</Badge>
            </div>
          </div>
        )}

        {!current && !nextUp && (
          <div className="bg-white rounded-2xl p-8 shadow-sm border border-border text-center">
            <Users className="h-16 w-16 mx-auto text-muted-foreground opacity-50 mb-4" />
            <h3 className="font-heading text-lg font-semibold text-foreground">Tidak Ada Antrian</h3>
            <p className="text-muted-foreground text-sm mt-1">Belum ada antrian saat ini.</p>
          </div>
        )}

        {/* Waiting List */}
        {waiting.length > 0 && (
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-border">
            <div className="flex items-center gap-2 mb-4">
              <Users className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-medium text-foreground text-sm">Daftar Antrian</h3>
              <Badge variant="outline">{waiting.length}</Badge>
            </div>
            <div className="space-y-2">
              {waiting.map((q, i) => (
                <div key={q.id} className={`flex items-center justify-between p-3 rounded-lg ${
                  i === 0 ? 'bg-amber-50 border border-amber-200' : 'bg-surface-hover'
                }`}>
                  <div className="flex items-center gap-3">
                    <span className={`font-heading font-bold ${
                      i === 0 ? 'text-amber-700 text-lg' : 'text-foreground'
                    }`}>
                      {q.display_number}
                    </span>
                    <span className="text-xs text-muted-foreground">{q.services?.name}</span>
                  </div>
                  {i === 0 && <Badge variant="warning">Next</Badge>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Live indicator */}
        <div className="text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
          <span className="flex h-2 w-2 rounded-full bg-green-500 animate-pulse" />
          Live — Data diperbarui otomatis
        </div>
      </div>
    </div>
  );
}
