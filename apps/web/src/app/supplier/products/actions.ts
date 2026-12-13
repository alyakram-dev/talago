'use server';

import {
  destinations,
  getDb,
  priceRules,
  productMedia,
  productOptions,
  products,
  productTranslations,
} from '@talago/db';
import { and, asc, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireSupplier } from '@/lib/data/supplier';

export type ProductFormState = { error?: string };

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? '').trim();
}

function num(formData: FormData, key: string, fallback: number): number {
  const value = Number(str(formData, key));
  return Number.isFinite(value) ? value : fallback;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 70);
}

export async function createSupplierProductAction(
  _prev: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  const { supplierId } = await requireSupplier();

  const title = str(formData, 'title');
  const summary = str(formData, 'summary');
  const description = str(formData, 'description');
  const destinationId = str(formData, 'destinationId');
  const type = str(formData, 'type') as 'experience' | 'stay' | 'transfer';
  const currency = str(formData, 'currency') || 'EUR';
  const adultPrice = num(formData, 'adultPrice', 0);
  const childPrice = num(formData, 'childPrice', 0);
  const durationHours = num(formData, 'durationHours', 2);
  const minParticipants = Math.max(1, num(formData, 'minParticipants', 1));
  const maxParticipants = Math.max(minParticipants, num(formData, 'maxParticipants', 20));
  const freeCancellationHours = Math.max(0, num(formData, 'freeCancellationHours', 24));
  const imageUrl = str(formData, 'imageUrl');

  if (title.length < 10) return { error: 'Title must be at least 10 characters.' };
  if (summary.length < 20) return { error: 'Summary must be at least 20 characters.' };
  if (description.length < 80) return { error: 'Description must be at least 80 characters.' };
  if (!destinationId) return { error: 'Choose a destination.' };
  if (!['experience', 'stay', 'transfer'].includes(type))
    return { error: 'Choose a product type.' };
  if (adultPrice <= 0) return { error: 'Adult price must be greater than zero.' };
  if (childPrice < 0) return { error: 'Child price cannot be negative.' };

  const db = getDb();
  const [destination] = await db
    .select({ id: destinations.id, name: destinations.name })
    .from(destinations)
    .where(and(eq(destinations.id, destinationId), eq(destinations.status, 'active')))
    .limit(1);
  if (!destination) return { error: 'That destination is not available.' };

  const base = slugify(title) || `product-${Date.now()}`;
  let slug = base;
  for (let i = 2; i < 40; i++) {
    const [existing] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.slug, slug))
      .limit(1);
    if (!existing) break;
    slug = `${base}-${i}`;
  }

  const adultMinor = Math.round(adultPrice * 100);
  const childMinor = Math.round(childPrice * 100);

  await db.transaction(async (tx) => {
    const [product] = await tx
      .insert(products)
      .values({
        supplierId,
        destinationId,
        type,
        status: 'pending_review',
        slug,
        durationMinutes: Math.round(durationHours * 60),
        minParticipants,
        maxParticipants,
        freeCancellationHours,
        instantConfirmation: true,
      })
      .returning();
    if (!product) throw new Error('Could not create product');

    await tx.insert(productTranslations).values({
      productId: product.id,
      locale: 'en',
      title,
      summary,
      description,
      highlights: [],
      included: [],
      excluded: [],
      whatToBring: [],
      state: 'published',
      translatedBy: 'supplier',
    });

    const [option] = await tx
      .insert(productOptions)
      .values({
        productId: product.id,
        code: 'standard',
        name: 'Standard',
        nameTranslations: {},
        durationMinutes: Math.round(durationHours * 60),
        minParticipants,
        maxParticipants,
        sortOrder: 0,
        isActive: true,
      })
      .returning();

    if (option) {
      const rows = [
        { audience: 'adult' as const, amountMinor: adultMinor, currency },
        ...(childMinor > 0
          ? [{ audience: 'child' as const, amountMinor: childMinor, currency }]
          : []),
      ];
      await tx.insert(priceRules).values(
        rows.map((row) => ({
          optionId: option.id,
          audience: row.audience,
          amountMinor: row.amountMinor,
          currency: row.currency,
          per: 'person',
          isActive: true,
        })),
      );
    }

    if (imageUrl) {
      await tx.insert(productMedia).values({
        productId: product.id,
        url: imageUrl,
        kind: 'image',
        altTranslations: { en: title },
        isCover: true,
        approved: true,
        sortOrder: 0,
      });
    }
  });

  revalidatePath('/supplier/products');
  redirect('/supplier/products');
}

export async function supplierDestinations() {
  const db = getDb();
  return db
    .select({ id: destinations.id, name: destinations.name })
    .from(destinations)
    .where(eq(destinations.status, 'active'))
    .orderBy(asc(destinations.name));
}
