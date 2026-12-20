-- The batch list reads every open batch's readings and step feeds by batch_id
-- to work out its fermentation status. Neither table had an index that covers
-- it: the only one on fermentation_readings.batch_id is partial, final
-- readings only. Both tables are small, so a plain build holds its write lock
-- briefly; drizzle migrate runs in a transaction, where CONCURRENTLY can't.
-- squawk-ignore require-concurrent-index-creation
CREATE INDEX "ix_fermentation_readings_batch_date" ON "fermentation_readings" USING btree ("batch_id","date");--> statement-breakpoint
-- squawk-ignore require-concurrent-index-creation
CREATE INDEX "ix_step_feeds_batch_date" ON "step_feeds" USING btree ("batch_id","date");
