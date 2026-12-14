'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { processRefund } from '@/lib/data/refunds';

export async function approveRefundAction(formData: FormData): Promise<void> {
  const actor = await requireRole('admin');
  const id = String(formData.get('id') ?? '');
  const note = String(formData.get('note') ?? '').trim() || undefined;
  if (!id) return;
  await processRefund(id, actor.id, 'approve', note);
  revalidatePath('/admin/refunds');
  revalidatePath('/admin/bookings');
}

export async function rejectRefundAction(formData: FormData): Promise<void> {
  const actor = await requireRole('admin');
  const id = String(formData.get('id') ?? '');
  const note = String(formData.get('note') ?? '').trim() || undefined;
  if (!id) return;
  await processRefund(id, actor.id, 'reject', note);
  revalidatePath('/admin/refunds');
}
