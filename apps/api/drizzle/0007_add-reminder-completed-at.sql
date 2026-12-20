ALTER TABLE "reminders" ADD COLUMN "completed_at" timestamp with time zone;--> statement-breakpoint
-- reminders has had no route or client until now, so the table is empty and a
-- plain CREATE INDEX blocks nothing. CONCURRENTLY can't run inside drizzle's
-- migration transaction.
-- squawk-ignore require-concurrent-index-creation
CREATE INDEX "ix_reminders_batch_remind_date" ON "reminders" USING btree ("batch_id","remind_date");
