'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useParams } from 'next/navigation';

export default function DisplayTVPage() {
  const params = useParams();
  const slug = params.slug as string;
  const [outlet, setOutlet] = useState<any>(null);
  const [queues, setQueues] = useState<any[]>([]);
  const [currentTime, setCurrentTime] = useState(new Date());
  const supabase = createClient();

  const loadData = useCallback(async () => {
    try {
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
    } catch (err) {
      console.error('[DISPLAY][ERROR]', err);
    }
  }, [slug, supabase]);

  useEffect(() => {
    loadData();

    // Clock update
    const clockInterval = setInterval(() => setCurrentTime(new Date()), 1000);

    // Realtime subscription
    let channel: any;
    const setupChannel = async () => {
      const { data: outletData } = await supabase
        .from('outlets')
        .select('id')
        .eq('slug', slug)
        .single();

      if (outletData) {
        channel = supabase
          .channel(`display-${outletData.id}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'queues',
              filter: `outlet_id=eq.${outletData.id}`,
            },
            () => loadData()
          )
          .subscribe();
      }
    };
    setupChannel();

    // Also poll every 10s as backup
    const pollInterval = setInterval(loadData, 10000);

    return () => {
      clearInterval(clockInterval);
      clearInterval(pollInterval);
      if (channel) supabase.removeChannel(channel);
    };
  }, [slug, loadData, supabase]);

  const called = queues.filter(q => q.status === 'called');
  const waiting = queues.filter(q => q.status === 'waiting');
  const current = called[called.length - 1] || null;
  const nextFive = waiting.slice(0, 5);

  const primaryColor = outlet?.custom_color || '#0e3d43';

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: primaryColor }}
    >
      {/* Clock & Info Bar */}
      <div className="flex items-center justify-between px-12 py-6 text-white/90 border-b border-white/10">
        <div>
          <h1 className="text-2xl font-bold font-heading">{outlet?.name || 'Loading...'}</h1>
        </div>
        <div className="text-right">
          <p className="text-5xl font-bold font-mono tabular-nums">
            {currentTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
          </p>
          <p className="text-lg text-white/60">
            {currentTime.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-12 py-8">
        {current ? (
          <>
            <p className="text-2xl text-white/70 mb-4 font-medium tracking-wide uppercase">
              Sedang Dilayani
            </p>
            <p className="text-[12rem] font-heading font-extrabold text-white leading-none mb-6 tracking-wider">
              {current.display_number}
            </p>
            <p className="text-2xl text-white/80 font-medium">
              {current.services?.name}
              {current.customer_name && ` — ${current.customer_name}`}
            </p>
          </>
        ) : (
          <>
            <p className="text-[4rem] font-heading font-extrabold text-white/30 mb-4">-</p>
            <p className="text-3xl text-white/50 font-medium">Belum Ada Antrian</p>
          </>
        )}
      </div>

      {/* Next Up Section */}
      {nextFive.length > 0 && (
        <div className="border-t border-white/10 px-12 py-8">
          <div className="flex items-center gap-8 justify-center">
            {nextFive.map((q, i) => (
              <div
                key={q.id}
                className={`text-center px-8 py-4 rounded-2xl ${
                  i === 0 ? 'bg-white/20' : 'bg-white/5'
                }`}
              >
                <p className={`font-heading font-bold ${
                  i === 0 ? 'text-5xl text-white' : 'text-3xl text-white/60'
                }`}>
                  {q.display_number}
                </p>
                <p className="text-sm text-white/50 mt-1">{q.services?.name}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="px-12 py-4 text-center border-t border-white/10">
        <p className="text-white/40 text-sm">Powered by WEBGENZ ANTRIAN</p>
      </div>
    </div>
  );
}
