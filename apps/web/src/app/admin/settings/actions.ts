'use server';

import { getDb, settings } from '@talago/db';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { encryptSecret, isEncryptionConfigured } from '@/lib/crypto';

export type SettingsState = { error?: string; ok?: string };

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? '').trim();
}

async function upsertSettings(
  entries: Array<{ key: string; value: unknown; isSecret?: boolean }>,
  actorId: string,
) {
  const db = getDb();
  for (const entry of entries) {
    await db
      .insert(settings)
      .values({
        key: entry.key,
        value: entry.value,
        isSecret: entry.isSecret ?? false,
        updatedBy: actorId,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: settings.key,
        set: {
          value: entry.value,
          updatedBy: actorId,
          updatedAt: new Date(),
        },
      });
  }
}

export async function savePlatformSettingsAction(
  _prev: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const actor = await requireRole('admin');

  const supportEmail = str(formData, 'supportEmail');
  if (supportEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(supportEmail)) {
    return { error: 'صيغة البريد الإلكتروني للدعم غير صحيحة.' };
  }

  const commissionPercent = Number(str(formData, 'commissionBps') || '15');
  if (!Number.isFinite(commissionPercent) || commissionPercent < 0 || commissionPercent > 60) {
    return { error: 'نسبة العمولة يجب أن تكون بين 0% و60%.' };
  }

  const holdMinutes = Number(str(formData, 'holdMinutes') || '15');
  if (!Number.isFinite(holdMinutes) || holdMinutes < 5 || holdMinutes > 120) {
    return { error: 'مدة حجز المقعد يجب أن تكون بين 5 و120 دقيقة.' };
  }

  const defaultLocale = str(formData, 'defaultLocale') || 'en';
  const defaultCurrency = (str(formData, 'defaultCurrency') || 'EUR').toUpperCase();

  await upsertSettings(
    [
      { key: 'platform.name', value: str(formData, 'platformName') || 'TALAGO' },
      { key: 'platform.supportEmail', value: supportEmail },
      { key: 'platform.defaultLocale', value: defaultLocale },
      { key: 'platform.defaultCurrency', value: defaultCurrency },
      { key: 'platform.commissionBps', value: Math.round(commissionPercent * 100) },
      { key: 'company.legalName', value: str(formData, 'legalName') },
      { key: 'company.registrationNumber', value: str(formData, 'registrationNumber') },
      { key: 'company.taxId', value: str(formData, 'taxId') },
      { key: 'company.tourismLicense', value: str(formData, 'tourismLicense') },
      { key: 'company.address', value: str(formData, 'address') },
      { key: 'payments.holdMinutes', value: Math.round(holdMinutes) },
      { key: 'ai.translationEnabled', value: formData.get('translationEnabled') === 'on' },
      {
        key: 'ai.autoPublishTranslations',
        value: formData.get('autoPublishTranslations') === 'on',
      },
      {
        key: 'notifications.whatsappEnabled',
        value: formData.get('whatsappEnabled') === 'on',
      },
    ],
    actor.id,
  );

  revalidatePath('/admin/settings');
  return { ok: 'Settings saved.' };
}

export async function savePaymentSettingsAction(
  _prev: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const actor = await requireRole('admin');

  const providerRaw = str(formData, 'activeProvider');
  const activeProvider = providerRaw === 'tap' || providerRaw === 'paymob' ? providerRaw : 'mock';

  const tapPublicKey = str(formData, 'tapPublicKey');
  const tapSecretKey = str(formData, 'tapSecretKey');
  const paymobApiKey = str(formData, 'paymobApiKey');

  if ((tapSecretKey || paymobApiKey) && !isEncryptionConfigured()) {
    return {
      error:
        'APP_SECRET غير مضبوط — لا يمكن تشفير مفاتيح الدفع. أضف APP_SECRET (32 حرفًا على الأقل) أولًا.',
    };
  }

  const entries: Array<{ key: string; value: unknown; isSecret?: boolean }> = [
    { key: 'payments.activeProvider', value: activeProvider },
    { key: 'payments.tap.publicKey', value: tapPublicKey },
  ];

  if (tapSecretKey) {
    entries.push(
      { key: 'payments.tap.secretKey', value: encryptSecret(tapSecretKey), isSecret: true },
      { key: 'payments.tap.secretKeyLast4', value: tapSecretKey.slice(-4) },
    );
  }
  if (paymobApiKey) {
    entries.push(
      { key: 'payments.paymob.apiKey', value: encryptSecret(paymobApiKey), isSecret: true },
      { key: 'payments.paymob.apiKeyLast4', value: paymobApiKey.slice(-4) },
    );
  }

  await upsertSettings(entries, actor.id);
  revalidatePath('/admin/settings');
  revalidatePath('/admin/languages');
  return { ok: 'Payment settings saved.' };
}
