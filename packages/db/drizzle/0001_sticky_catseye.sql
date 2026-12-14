CREATE TYPE "public"."checkout_status" AS ENUM('pending', 'requires_action', 'paid', 'failed', 'cancelled');--> statement-breakpoint
CREATE TABLE "checkout_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference" text NOT NULL,
	"customer_id" uuid,
	"customer_email" text NOT NULL,
	"customer_name" text NOT NULL,
	"customer_phone" text,
	"locale" text DEFAULT 'en' NOT NULL,
	"status" "checkout_status" DEFAULT 'pending' NOT NULL,
	"currency" text NOT NULL,
	"total_minor" integer NOT NULL,
	"idempotency_key" text,
	"special_requests" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "payments" ALTER COLUMN "booking_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "checkout_group_id" uuid;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "service_end_date" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "nights" integer;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "checkout_group_id" uuid;--> statement-breakpoint
ALTER TABLE "checkout_groups" ADD CONSTRAINT "checkout_groups_customer_id_profiles_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "checkout_groups_reference_uq" ON "checkout_groups" USING btree ("reference");--> statement-breakpoint
CREATE UNIQUE INDEX "checkout_groups_idempotency_uq" ON "checkout_groups" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "checkout_groups_email_idx" ON "checkout_groups" USING btree ("customer_email");--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_checkout_group_id_checkout_groups_id_fk" FOREIGN KEY ("checkout_group_id") REFERENCES "public"."checkout_groups"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_checkout_group_id_checkout_groups_id_fk" FOREIGN KEY ("checkout_group_id") REFERENCES "public"."checkout_groups"("id") ON DELETE cascade ON UPDATE no action;