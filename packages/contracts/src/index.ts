import { z } from 'zod';

export const productTypeSchema = z.enum(['experience', 'stay', 'transfer']);
export type ProductType = z.infer<typeof productTypeSchema>;

export const bookingStatusSchema = z.enum([
  'pending',
  'confirmed',
  'fulfilled',
  'cancelled_by_customer',
  'cancelled_by_supplier',
  'expired',
  'no_show',
]);
export type BookingStatus = z.infer<typeof bookingStatusSchema>;

export const localeCodeSchema = z.string().min(2).max(10);

export const searchSchema = z.object({
  destination: z.string().max(100).optional(),
  date: z.string().date().optional(),
  guests: z.coerce.number().int().positive().max(100).optional(),
  type: productTypeSchema.optional(),
});

export const createBookingSchema = z.object({
  productId: z.uuid(),
  optionId: z.uuid(),
  slotId: z.uuid(),
  adults: z.number().int().min(1).max(50),
  children: z.number().int().min(0).max(50).default(0),
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.email(),
  customerPhone: z.string().trim().max(50).optional(),
  specialRequests: z.string().trim().max(1000).optional(),
  locale: localeCodeSchema.default('en'),
  idempotencyKey: z.string().min(12).max(100),
});
export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const supplierProductSchema = z.object({
  title: z.string().trim().min(10).max(160),
  summary: z.string().trim().min(20).max(300),
  description: z.string().trim().min(80).max(20_000),
  destinationId: z.uuid(),
  type: productTypeSchema,
  durationMinutes: z.number().int().positive().max(100_000),
  minParticipants: z.number().int().positive().max(1000),
  maxParticipants: z.number().int().positive().max(1000),
  freeCancellationHours: z
    .number()
    .int()
    .min(0)
    .max(24 * 365),
});
