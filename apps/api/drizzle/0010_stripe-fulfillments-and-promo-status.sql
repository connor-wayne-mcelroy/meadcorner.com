CREATE TABLE "stripe_fulfillments" (
	"purchase_id" text PRIMARY KEY NOT NULL,
	-- tag_sets.id is an integer; this column mirrors it.
	-- squawk-ignore prefer-bigint-over-int
	"tag_set_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "promo_redemptions" ADD COLUMN "status" text DEFAULT 'granted' NOT NULL;