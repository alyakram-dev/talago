'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { processNotificationQueue, retryFailedNotifications } from '@/lib/notifications/worker';

export async function runNotificationQueueAction(): Promise<void> {
  await requireRole('admin');
  await processNotificationQueue(50);
  revalidatePath('/admin/notifications');
}

export async function retryNotificationsAction(): Promise<void> {
  await requireRole('admin');
  await retryFailedNotifications();
  revalidatePath('/admin/notifications');
}
