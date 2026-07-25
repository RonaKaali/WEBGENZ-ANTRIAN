'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { Download, Calendar, BarChart3 } from 'lucide-react';
import { useParams } from 'next/navigation';
import Papa from 'papaparse';

const COLORS = ['#0e3d43', '#F59E0B', '#10b981', '#ef4444', '#3b82f6', '#8b5cf6'];

export default function ReportsPage() {
  const params = useParams();
  const outletId = params.outletId as string;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [outlet, setOutlet] = useState<any>(null);
  const [queues, setQueues] = useState<any[]>([]);
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0],
  });
  const supabase = createClient();

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: outletData } = await supabase
        .from('outlets')
        .select('name')
        .eq('id', outletId)
        .single();
      setOutlet(outletData);

      const { data, error: fetchError } = await supabase
        .from('queues')
        .select('*, services(name, prefix)')
        .eq('outlet_id', outletId)
        .gte('created_at', dateRange.start)
        .lte('created_at', dateRange.end + 'T23:59:59')
        .order('created_at', { ascending: true });

      if (fetchError) throw fetchError;
      setQueues(data || []);
    } catch (err: any) {
      console.error('[REPORTS][ERROR]', err);
      setError(err.message || 'Gagal memuat laporan');
    } finally {
      setLoading(false);
    }
  }, [outletId, dateRange, supabase]);

  useEffect(() => { loadData(); }, [loadData]);

  function exportCSV() {
    const csvData = queues.map(q => ({
      'Nomor Antrian': q.display_number,
      'Layanan': q.services?.name || '-',
      'Nama': q.customer_name || '-',
      'Status': q.status,
      'Waktu Ambil': new Date(q.created_at).toLocaleString('id-ID'),
      'Waktu Dipanggil': q.called_at ? new Date(q.called_at).toLocaleString('id-ID') : '-',
      'Waktu Selesai': q.completed_at ? new Date(q.completed_at).toLocaleString('id-ID') : '-',
    }));

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `laporan-antrian-${outletId}-${dateRange.start}-${dateRange.end}.csv`;
    link.click();
  }

  // Compute stats
  const totalQueues = queues.length;
  const completed = queues.filter(q => q.status === 'completed').length;
  const skipped = queues.filter(q => q.status === 'skipped').length;
  const called = queues.filter(q => q.status === 'called').length;
  const waiting = queues.filter(q => q.status === 'waiting').length;

  // Daily chart data
  const dailyData: Record<string, number> = {};
  queues.forEach(q => {
    const day = new Date(q.created_at).toISOString().split('T')[0];
    dailyData[day] = (dailyData[day] || 0) + 1;
  });
  const dailyChart = Object.entries(dailyData)
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Service distribution
  const serviceData: Record<string, number> = {};
  queues.forEach(q => {
    const name = q.services?.name || 'Unknown';
    serviceData[name] = (serviceData[name] || 0) + 1;
  });
  const serviceChart = Object.entries(serviceData).map(([name, value]) => ({ name, value }));

  // Status distribution
  const statusData = [
    { name: 'Selesai', value: completed },
    { name: 'Dipanggil', value: called },
    { name: 'Menunggu', value: waiting },
    { name: 'Dilewati', value: skipped },
  ].filter(d => d.value > 0);

  // Average wait time
  const avgWait = queues
    .filter(q => q.status === 'completed' && q.called_at)
    .reduce((acc, q) => {
      const wait = new Date(q.called_at).getTime() - new Date(q.created_at).getTime();
      return acc + wait / 60000;
    }, 0) / (completed || 1);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">Laporan & Statistik</h1>
          <p className="text-muted-foreground">{outlet?.name || 'Outlet'}</p>
        </div>
        <Button onClick={exportCSV} variant="accent" disabled={queues.length === 0}>
          <Download className="h-4 w-4 mr-2" /> Export CSV
        </Button>
      </div>

      {/* Date Filter */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <Input
                id="start"
                type="date"
                value={dateRange.start}
                onChange={e => setDateRange({ ...dateRange, start: e.target.value })}
                className="w-40"
              />
            </div>
            <span className="text-muted-foreground">s/d</span>
            <Input
              id="end"
              type="date"
              value={dateRange.end}
              onChange={e => setDateRange({ ...dateRange, end: e.target.value })}
              className="w-40"
            />
            <Button onClick={loadData} variant="default" size="sm">Terapkan</Button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-600">{error}</div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total Antrian</p>
            <p className="text-3xl font-bold font-heading text-foreground">{loading ? '-' : totalQueues}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Selesai</p>
            <p className="text-3xl font-bold font-heading text-emerald-600">{loading ? '-' : completed}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Rata-rata Tunggu</p>
            <p className="text-3xl font-bold font-heading text-accent">{loading ? '-' : `${Math.round(avgWait)} menit`}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Dilewati</p>
            <p className="text-3xl font-bold font-heading text-red-500">{loading ? '-' : skipped}</p>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      ) : queues.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <BarChart3 className="h-16 w-16 text-muted-foreground opacity-30 mb-4" />
          <h3 className="font-heading text-lg font-semibold text-foreground">Belum Ada Data</h3>
          <p className="text-muted-foreground mt-2">Tidak ada antrian dalam periode yang dipilih.</p>
        </div>
      ) : (
        <>
          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Antrian Harian</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dailyChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 12 }} tickFormatter={v => new Date(v).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#0e3d43" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Distribusi Layanan</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={serviceChart}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }: Record<string, any>) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {serviceChart.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Status Distribution */}
          {statusData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Status Antrian</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis type="number" />
                      <YAxis dataKey="name" type="category" width={100} />
                      <Tooltip />
                      <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                        {statusData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
