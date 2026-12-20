-- Inline FK + check constraints in CREATE TABLE so squawk's
-- `adding-foreign-key-constraint` / `constraint-missing-not-valid` rules
-- don't fire — those warnings target ALTER TABLE ADD CONSTRAINT on
-- existing populated tables, not a brand-new table being created here.
-- batch_id is `integer` to match meadBatches.id (also integer); silencing
-- prefer-bigint-over-int until the schema-wide ID widening happens.
-- squawk-ignore-next-statement: prefer-bigint-over-int
CREATE TABLE "batch_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"batch_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "batch_comments_batch_id_mead_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."mead_batches"("id") ON DELETE cascade,
	CONSTRAINT "batch_comments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade,
	CONSTRAINT "batch_comments_content_length_check" CHECK (length("batch_comments"."content") >= 1 AND length("batch_comments"."content") <= 2000)
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "email_comments_enabled" boolean DEFAULT true NOT NULL;--> statement-breakpoint
-- Brand-new empty table — CONCURRENTLY would require running outside a
-- transaction (which drizzle migrate doesn't do) and isn't needed when
-- there are no rows to index.
-- squawk-ignore-next-statement: require-concurrent-index-creation
CREATE INDEX "batch_comments_batch_idx" ON "batch_comments" USING btree ("batch_id","created_at");
