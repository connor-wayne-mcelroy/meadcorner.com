-- squawk-ignore-file prefer-bigint-over-int
-- Hydrometer support (docs/plans/hydrometer-integration.md). Additive only:
-- four brand-new tables and one enum, nothing existing is altered.
--
-- FK and check constraints are inlined in CREATE TABLE so squawk's
-- `adding-foreign-key-constraint` / `constraint-missing-not-valid` rules
-- don't fire — those target ALTER TABLE ADD CONSTRAINT on populated tables.
-- Tables are created in dependency order for the inline FKs.
-- Columns referencing users.id / mead_batches.id / each other are `integer`
-- to match existing ids, so prefer-bigint-over-int is silenced for the whole
-- file (above) until the schema-wide ID widening happens. Squawk's per-line
-- ignore only covers the next line, which would mean one comment per column.
CREATE TYPE "public"."hydrometer_brand" AS ENUM('rapt_pill', 'tilt');--> statement-breakpoint
CREATE TABLE "hydrometer_ingest_tokens" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "hydrometer_ingest_tokens_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"token_hash" text NOT NULL,
	"token_ciphertext" text NOT NULL,
	"last_rejection_at" timestamp with time zone,
	"last_rejection_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "hydrometer_ingest_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "hydrometer_ingest_tokens_rejection_reason_length_check" CHECK (length("hydrometer_ingest_tokens"."last_rejection_reason") <= 200)
);
--> statement-breakpoint
CREATE TABLE "hydrometers" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "hydrometers_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"brand" "hydrometer_brand" NOT NULL,
	"external_key" text NOT NULL,
	"name" text NOT NULL,
	"last_reading_at" timestamp with time zone,
	"last_battery" numeric,
	"last_rssi" integer,
	"last_rejection_at" timestamp with time zone,
	"last_rejection_reason" text,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hydrometers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "hydrometers_name_length_check" CHECK (length("hydrometers"."name") >= 1 AND length("hydrometers"."name") <= 50),
	CONSTRAINT "hydrometers_external_key_length_check" CHECK (length("hydrometers"."external_key") >= 1 AND length("hydrometers"."external_key") <= 100),
	CONSTRAINT "hydrometers_rejection_reason_length_check" CHECK (length("hydrometers"."last_rejection_reason") <= 200)
);
--> statement-breakpoint
CREATE TABLE "hydrometer_attachments" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "hydrometer_attachments_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"hydrometer_id" integer NOT NULL,
	"batch_id" integer NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	"gravity_offset" numeric DEFAULT 0 NOT NULL,
	"is_backfill" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hydrometer_attachments_hydrometer_id_hydrometers_id_fk" FOREIGN KEY ("hydrometer_id") REFERENCES "public"."hydrometers"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "hydrometer_attachments_batch_id_mead_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."mead_batches"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "hydrometer_attachments_interval_check" CHECK ("hydrometer_attachments"."ended_at" IS NULL OR "hydrometer_attachments"."ended_at" >= "hydrometer_attachments"."started_at"),
	CONSTRAINT "hydrometer_attachments_offset_range_check" CHECK ("hydrometer_attachments"."gravity_offset" >= -0.020 AND "hydrometer_attachments"."gravity_offset" <= 0.020)
);
--> statement-breakpoint
CREATE TABLE "hydrometer_readings" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "hydrometer_readings_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"hydrometer_id" integer NOT NULL,
	"attachment_id" integer,
	"recorded_at" timestamp with time zone NOT NULL,
	"specific_gravity_raw" numeric NOT NULL,
	"temperature_c" numeric,
	"battery" numeric,
	"rssi" integer,
	"raw_payload" jsonb NOT NULL,
	CONSTRAINT "hydrometer_readings_hydrometer_id_hydrometers_id_fk" FOREIGN KEY ("hydrometer_id") REFERENCES "public"."hydrometers"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "hydrometer_readings_attachment_id_hydrometer_attachments_id_fk" FOREIGN KEY ("attachment_id") REFERENCES "public"."hydrometer_attachments"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "hydrometer_readings_gravity_range_check" CHECK ("hydrometer_readings"."specific_gravity_raw" >= 0.980 AND "hydrometer_readings"."specific_gravity_raw" <= 1.200),
	CONSTRAINT "hydrometer_readings_temperature_range_check" CHECK ("hydrometer_readings"."temperature_c" IS NULL OR ("hydrometer_readings"."temperature_c" >= -10 AND "hydrometer_readings"."temperature_c" <= 60))
);
--> statement-breakpoint
-- Indexes below are on brand-new empty tables — CONCURRENTLY would require
-- running outside a transaction (which drizzle migrate doesn't do) and isn't
-- needed when there are no rows to index.
-- squawk-ignore require-concurrent-index-creation
CREATE UNIQUE INDEX "ux_hydrometer_ingest_tokens_hash" ON "hydrometer_ingest_tokens" USING btree ("token_hash");--> statement-breakpoint
-- squawk-ignore require-concurrent-index-creation
CREATE UNIQUE INDEX "ux_hydrometer_ingest_tokens_active_user" ON "hydrometer_ingest_tokens" USING btree ("user_id") WHERE "hydrometer_ingest_tokens"."revoked_at" IS NULL;--> statement-breakpoint
-- squawk-ignore require-concurrent-index-creation
CREATE UNIQUE INDEX "ux_hydrometers_user_brand_external_key" ON "hydrometers" USING btree ("user_id","brand","external_key");--> statement-breakpoint
-- squawk-ignore require-concurrent-index-creation
CREATE UNIQUE INDEX "ux_hydrometer_attachments_open" ON "hydrometer_attachments" USING btree ("hydrometer_id") WHERE "hydrometer_attachments"."ended_at" IS NULL;--> statement-breakpoint
-- squawk-ignore require-concurrent-index-creation
CREATE INDEX "ix_hydrometer_attachments_batch" ON "hydrometer_attachments" USING btree ("batch_id");--> statement-breakpoint
-- squawk-ignore require-concurrent-index-creation
CREATE INDEX "ix_hydrometer_attachments_hydrometer_started" ON "hydrometer_attachments" USING btree ("hydrometer_id","started_at");--> statement-breakpoint
-- squawk-ignore require-concurrent-index-creation
CREATE INDEX "ix_hydrometer_readings_attachment_recorded" ON "hydrometer_readings" USING btree ("attachment_id","recorded_at");--> statement-breakpoint
-- squawk-ignore require-concurrent-index-creation
CREATE INDEX "ix_hydrometer_readings_hydrometer_recorded" ON "hydrometer_readings" USING btree ("hydrometer_id","recorded_at");--> statement-breakpoint
-- squawk-ignore require-concurrent-index-creation
CREATE INDEX "ix_hydrometer_readings_unattached_recorded" ON "hydrometer_readings" USING btree ("recorded_at") WHERE "hydrometer_readings"."attachment_id" IS NULL;
