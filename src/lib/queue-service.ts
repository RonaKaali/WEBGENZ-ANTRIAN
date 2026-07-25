import { createClient } from '@/lib/supabase/client';

export interface QueueData {
  id: string;
  queue_number: number;
  display_number: string;
  customer_name: string | null;
  phone_number: string | null;
  status: 'waiting' | 'called' | 'skipped' | 'completed' | 'noshow';
  called_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  service_id: string;
  outlet_id: string;
  services?: {
    id: string;
    name: string;
    prefix: string;
  };
}

export async function generateQueueNumber(outletId: string, serviceId: string) {
  const supabase = createClient();

  // Get service prefix
  const { data: service } = await supabase
    .from('services')
    .select('prefix, name')
    .eq('id', serviceId)
    .single();

  if (!service) throw new Error('Service not found');

  // Count today's queues for this service
  const today = new Date().toISOString().split('T')[0];
  const { count } = await supabase
    .from('queues')
    .select('*', { count: 'exact', head: true })
    .eq('service_id', serviceId)
    .gte('created_at', today);

  const queueNumber = (count || 0) + 1;
  const displayNumber = `${service.prefix}${String(queueNumber).padStart(3, '0')}`;

  return { queueNumber, displayNumber, serviceName: service.name };
}

export function formatDisplayNumber(prefix: string, number: number): string {
  return `${prefix}${String(number).padStart(3, '0')}`;
}

export async function createQueue(
  outletId: string,
  serviceId: string,
  customerName?: string,
  phoneNumber?: string
) {
  const supabase = createClient();
  const { queueNumber, displayNumber } = await generateQueueNumber(outletId, serviceId);

  const { error, data } = await supabase
    .from('queues')
    .insert({
      queue_number: queueNumber,
      display_number: displayNumber,
      customer_name: customerName || null,
      phone_number: phoneNumber || null,
      status: 'waiting',
      service_id: serviceId,
      outlet_id: outletId,
    })
    .select()
    .single();

  if (error) {
    console.error('[QUEUE][ERROR] Failed to create queue:', error.message);
    throw new Error(error.message);
  }

  return data as QueueData;
}

export async function updateQueueStatus(
  queueId: string,
  outletId: string,
  status: 'waiting' | 'called' | 'skipped' | 'completed' | 'noshow'
) {
  const supabase = createClient();

  const updates: Record<string, any> = { status };

  if (status === 'called') {
    updates.called_at = new Date().toISOString();
  } else if (status === 'completed') {
    updates.completed_at = new Date().toISOString();
  }
  updates.updated_at = new Date().toISOString();

  const { error } = await supabase
    .from('queues')
    .update(updates)
    .eq('id', queueId)
    .eq('outlet_id', outletId);

  if (error) {
    console.error('[QUEUE][ERROR] Failed to update queue status:', error.message);
    throw new Error(error.message);
  }
}

export async function getOutletBySlug(slug: string) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('outlets')
    .select('*, organizations(name, logo)')
    .eq('slug', slug)
    .single();

  if (error) {
    console.error('[QUEUE][ERROR] Failed to get outlet:', error.message);
    return null;
  }
  return data;
}

export async function getOutletServices(outletId: string) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('outlet_id', outletId)
    .order('name');

  if (error) {
    console.error('[QUEUE][ERROR] Failed to get services:', error.message);
    return [];
  }
  return data;
}

export async function getQueueStats(outletId: string) {
  const supabase = createClient();
  const today = new Date().toISOString().split('T')[0];

  const [waitingCount, calledCount, completedCount, totalToday] = await Promise.all([
    supabase
      .from('queues')
      .select('*', { count: 'exact', head: true })
      .eq('outlet_id', outletId)
      .eq('status', 'waiting')
      .gte('created_at', today),
    supabase
      .from('queues')
      .select('*', { count: 'exact', head: true })
      .eq('outlet_id', outletId)
      .eq('status', 'called')
      .gte('created_at', today),
    supabase
      .from('queues')
      .select('*', { count: 'exact', head: true })
      .eq('outlet_id', outletId)
      .eq('status', 'completed')
      .gte('created_at', today),
    supabase
      .from('queues')
      .select('*', { count: 'exact', head: true })
      .eq('outlet_id', outletId)
      .gte('created_at', today),
  ]);

  return {
    waiting: waitingCount.count || 0,
    called: calledCount.count || 0,
    completed: completedCount.count || 0,
    total: totalToday.count || 0,
  };
}
