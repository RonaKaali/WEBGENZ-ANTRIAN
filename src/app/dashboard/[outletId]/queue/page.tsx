'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Phone, SkipForward, CheckCircle, RefreshCw, Volume2, Users, Clock } from 'lucide-react';
import { updateQueueStatus } from '@/lib/queue-service';
import { useParams } from 'next/navigation';

const STATUS_COLORS: Record<string, string> = {
  waiting: 'bg-amber-50 text-amber-700 border-amber-200',
  called: 'bg-blue-50 text-blue-700 border-blue-200',
  skipped: 'bg-red-50 text-red-700 border-red-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  noshow: 'bg-gray-50 text-gray-500 border-gray-200',
};

const STATUS_LABELS: Record<string, string> = {
  waiting: 'Menunggu',
  called: 'Dipanggil',
  skipped: 'Dilewati',
  completed: 'Selesai',
  noshow: 'Tidak Hadir',
};

function speakNumber(text: string) {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'id-ID';
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;
    window.speechSynthesis.speak(utterance);
  }
}

export default function QueueManagementPage() {
  const params = useParams();
  const outletId = params.outletId as string;
  const [queues, setQueues] = useState<any[]>([]);
  const [outlet, setOutlet] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const supabase = createClient();

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Load outlet info
      const { data: outletData } = await supabase
        .from('outlets')
        .select('*')
        .eq('id', outletId)
        .single();
      setOutlet(outletData);

      // Load today's queues
      const today = new Date().toISOString().split('T')[0];
      const { data, error: fetchError } = await supabase
        .from('queues')
        .select('*, services(name, prefix)')
        .eq('outlet_id', outletId)
        .gte('created_at', today)
        .order('created_at', { ascending: true });

      if (fetchError) throw fetchError;
      setQueues(data || []);
    } catch (err: any) {
      console.error('[QUEUE][ERROR]', err);
      setError(err.message || 'Gagal memuat antrian');
    } finally {
      setLoading(false);
    }
  }, [outletId, supabase]);

  useEffect(() => {
    loadData();

    // Subscribe to realtime changes
    const channel = supabase
      .channel(`queue-${outletId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'queues',
          filter: `outlet_id=eq.${outletId}`,
        },
        () => {
          loadData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [outletId, loadData, supabase]);

  async function handleAction(queueId: string, status: 'waiting' | 'called' | 'skipped' | 'completed' | 'noshow') {
    try {
      setActionLoading(queueId);
      setError(null);

      if (status === 'called') {
        const queue = queues.find(q => q.id === queueId);
        const text = `Nomor antrian ${queue?.display_number}, silahkan menuju ke loket`;
        speakNumber(text);
      }

      await updateQueueStatus(queueId, outletId, status);
      await loadData();
    } catch (err: any) {
      console.error('[QUEUE][ERROR] Failed action:', err);
      setError(err.message || 'Gagal memperbarui antrian');
    } finally {
      setActionLoading(null);
    }
  }

  const waitingQueues = queues.filter(q => q.status === 'waiting');
  const calledQueues = queues.filter(q => q.status === 'called');
  const todayTotal = queues.length;

  if (loading && !outlet) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Manajemen Antrian
        </h1>
        {outlet && <p className="text-muted-foreground">{outlet.name}</p>}
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50">
              <Users className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{waitingQueues.length}</p>
              <p className="text-xs text-muted-foreground">Menunggu</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
              <Phone className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{calledQueues.length}</p>
              <p className="text-xs text-muted-foreground">Dipanggil</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50">
              <Clock className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{todayTotal}</p>
              <p className="text-xs text-muted-foreground">Total Hari Ini</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Currently Serving */}
      {calledQueues.length > 0 && (
        <Card className="border-blue-200 bg-blue-50/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600 mb-1">Sedang Dilayani</p>
                <p className="text-4xl font-bold text-blue-900 font-heading">
                  {calledQueues[0].display_number}
                </p>
                <p className="text-sm text-blue-700 mt-1">
                  {calledQueues[0].services?.name}
                  {calledQueues[0].customer_name && ` — ${calledQueues[0].customer_name}`}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="success"
                  size="lg"
                  onClick={() => handleAction(calledQueues[0].id, 'completed')}
                  disabled={actionLoading === calledQueues[0].id}
                  className="text-lg px-8"
                >
                  <CheckCircle className="h-6 w-6 mr-2" /> Selesai
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => speakNumber(`Nomor antrian ${calledQueues[0].display_number}, silahkan menuju ke loket`)}
                >
                  <Volume2 className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Waiting Queue */}
      <Card>
        <CardHeader>
          <CardTitle>Daftar Antrian</CardTitle>
        </CardHeader>
        <CardContent>
          {queues.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Belum ada antrian hari ini</p>
            </div>
          ) : (
            <div className="space-y-2">
              {queues.map((queue) => (
                <div
                  key={queue.id}
                  className={`flex items-center justify-between p-4 rounded-lg border transition-all ${
                    queue.status === 'called' ? 'border-blue-200 bg-blue-50/50' :
                    queue.status === 'waiting' ? 'border-border bg-white hover:bg-surface-hover' :
                    'border-border bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="text-center min-w-[60px]">
                      <p className={`font-heading text-xl font-bold ${
                        queue.status === 'called' ? 'text-blue-600' :
                        queue.status === 'completed' ? 'text-emerald-600' :
                        queue.status === 'skipped' ? 'text-red-500 line-through' :
                        'text-foreground'
                      }`}>
                        {queue.display_number}
                      </p>
                      <Badge variant={
                        queue.status === 'waiting' ? 'warning' :
                        queue.status === 'called' ? 'default' :
                        queue.status === 'completed' ? 'success' : 'outline'
                      } className="text-[10px]">
                        {STATUS_LABELS[queue.status]}
                      </Badge>
                    </div>
                    <div>
                      <p className="font-medium text-foreground text-sm">
                        {queue.services?.name || 'Layanan'}
                      </p>
                      {queue.customer_name && (
                        <p className="text-xs text-muted-foreground">{queue.customer_name}</p>
                      )}
                    </div>
                  </div>

                  {queue.status === 'waiting' && (
                    <div className="flex gap-2">
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => handleAction(queue.id, 'called')}
                        disabled={actionLoading === queue.id}
                        className="flex items-center gap-1"
                      >
                        <Phone className="h-4 w-4" /> Panggil
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleAction(queue.id, 'skipped')}
                        disabled={actionLoading === queue.id}
                      >
                        <SkipForward className="h-4 w-4" />
                      </Button>
                    </div>
                  )}

                  {queue.status === 'called' && (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => speakNumber(`Nomor antrian ${queue.display_number}, silahkan menuju ke loket`)}
                      >
                        <Volume2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAction(queue.id, 'waiting')}
                        disabled={actionLoading === queue.id}
                      >
                        <RefreshCw className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
