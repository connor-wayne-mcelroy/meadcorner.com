ALTER TABLE "users" ADD COLUMN "display_name" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "username" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "avatar_url" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "bio" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "is_profile_public" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "ux_users_username_lower" ON "users" USING btree (lower("username"));--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_display_name_length_check" CHECK (length("users"."display_name") <= 50);--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_username_length_check" CHECK (length("users"."username") >= 3 AND length("users"."username") <= 20);--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_username_format_check" CHECK ("users"."username" ~ '^[a-z0-9_]+$');--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_avatar_url_length_check" CHECK (length("users"."avatar_url") <= 1000);--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_bio_length_check" CHECK (length("users"."bio") <= 280);