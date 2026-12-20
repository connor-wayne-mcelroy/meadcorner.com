-- Custom-stream hydrometers (FG-15, docs/plans/hydrometer-integration.md).
-- Additive only: two new enum values for devices posting to /hooks/custom.
-- ADD VALUE runs inside drizzle's migration transaction (Postgres 12+); the
-- new values aren't used in the same transaction.
ALTER TYPE "public"."hydrometer_brand" ADD VALUE 'ispindel' AFTER 'tilt';--> statement-breakpoint
ALTER TYPE "public"."hydrometer_brand" ADD VALUE 'custom' AFTER 'ispindel';