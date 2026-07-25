'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useParams } from 'next/navigation';

export default function ServicesPage() {
  const params = useParams();
  const outletId = params.outletId as string;
  const [services, setServices] = useState<any[]>([]);
  const [outlet, setOutlet] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ name: '', prefix: '' });
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  const loadServices = useCallback(async () => {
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
        .from('services')
        .select('*')
        .eq('outlet_id', outletId)
        .order('name');
      if (fetchError) throw fetchError;
      setServices(data || []);
    } catch (err: any) {
      console.error('[SERVICES][ERROR]', err);
      setError(err.message || 'Gagal memuat layanan');
    } finally {
      setLoading(false);
    }
  }, [outletId, supabase]);

  useEffect(() => { loadServices(); }, [loadServices]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);

      if (editing) {
        const { error } = await supabase
          .from('services')
          .update({ name: form.name, prefix: form.prefix })
          .eq('id', editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('services')
          .insert({ name: form.name, prefix: form.prefix, outlet_id: outletId });
        if (error) throw error;
      }

      setShowForm(false);
      setEditing(null);
      setForm({ name: '', prefix: '' });
      loadServices();
    } catch (err: any) {
      console.error('[SERVICES][ERROR]', err);
      setError(err.message || 'Gagal menyimpan layanan');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Hapus layanan ini?')) return;
    try {
      const { error } = await supabase.from('services').delete().eq('id', id);
      if (error) throw error;
      loadServices();
    } catch (err: any) {
      console.error('[SERVICES][ERROR]', err);
      setError(err.message || 'Gagal menghapus layanan');
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">Layanan</h1>
          <p className="text-muted-foreground">{outlet?.name || 'Outlet'}</p>
        </div>
        <Button onClick={() => { setShowForm(!showForm); setEditing(null); setForm({ name: '', prefix: '' }); }} variant="accent">
          <Plus className="h-4 w-4 mr-2" /> Tambah Layanan
        </Button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-600">{error}</div>
      )}

      {showForm && (
        <Card className="animate-fade-in">
          <CardHeader>
            <CardTitle>{editing ? 'Edit Layanan' : 'Layanan Baru'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input id="name" label="Nama Layanan" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Mis: Potong Rambut" required />
                <Input id="prefix" label="Prefix Nomor" value={form.prefix} onChange={e => setForm({ ...form, prefix: e.target.value })} placeholder="Mis: A" maxLength={2} required />
              </div>
              <p className="text-xs text-muted-foreground">Prefix digunakan untuk nomor antrian. Contoh: prefix &quot;A&quot; akan menghasilkan nomor A001, A002, dst.</p>
              <div className="flex gap-3">
                <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : editing ? 'Simpan' : 'Tambah'}</Button>
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditing(null); }}>Batal</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {services.length === 0 && !showForm && (
        <div className="text-center py-20 text-muted-foreground">
          <p className="text-lg mb-2">Belum ada layanan</p>
          <p className="text-sm">Tambahkan layanan seperti &quot;Potong Rambut&quot;, &quot;Cuci Rambut&quot;, dll.</p>
        </div>
      )}

      <div className="space-y-2">
        {services.map((service) => (
          <div key={service.id} className="flex items-center justify-between p-4 rounded-lg border border-border bg-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary font-heading font-bold">
                {service.prefix}
              </div>
              <div>
                <p className="font-medium text-foreground">{service.name}</p>
                <p className="text-xs text-muted-foreground">Prefix: {service.prefix} → {service.prefix}001, {service.prefix}002</p>
              </div>
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" size="sm" onClick={() => {
                setEditing(service);
                setForm({ name: service.name, prefix: service.prefix });
                setShowForm(true);
              }}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => handleDelete(service.id)} className="text-red-500">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
