CREATE TYPE "public"."temperature_unit" AS ENUM('F', 'C');--> statement-breakpoint
CREATE TABLE "batch_ingredients" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "batch_ingredients_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"batch_id" integer NOT NULL,
	"ingredient_id" integer NOT NULL,
	"amount" numeric NOT NULL,
	"unit_id" integer NOT NULL,
	"notes" text,
	CONSTRAINT "batch_ingredients_notes_length_check" CHECK (length("batch_ingredients"."notes") <= 10000)
);
--> statement-breakpoint
CREATE TABLE "batch_likes" (
	"batch_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "batch_likes_batch_id_user_id_pk" PRIMARY KEY("batch_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "batch_photos" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "batch_photos_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"batch_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"url" text NOT NULL,
	"caption" text,
	"date" timestamp with time zone DEFAULT now(),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "batch_photos_url_length_check" CHECK (length("batch_photos"."url") <= 1000),
	CONSTRAINT "batch_photos_caption_length_check" CHECK (length("batch_photos"."caption") <= 10000)
);
--> statement-breakpoint
CREATE TABLE "bottlings" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "bottlings_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"batch_id" integer NOT NULL,
	"date" timestamp with time zone NOT NULL,
	"bottle_count" integer NOT NULL,
	"bottle_size" integer NOT NULL,
	"unit_id" integer,
	"carbonation_type_id" integer,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bottlings_notes_length_check" CHECK (length("bottlings"."notes") <= 10000)
);
--> statement-breakpoint
CREATE TABLE "carbonation_types" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "carbonation_types_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" varchar(50) NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "carbonation_types_name_unique" UNIQUE("name"),
	CONSTRAINT "carbonation_types_description_length_check" CHECK (length("carbonation_types"."description") <= 5000)
);
--> statement-breakpoint
CREATE TABLE "fermentation_readings" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "fermentation_readings_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"batch_id" integer NOT NULL,
	"date" timestamp with time zone DEFAULT now() NOT NULL,
	"specific_gravity" numeric NOT NULL,
	"is_final" boolean DEFAULT false NOT NULL,
	"notes" text,
	CONSTRAINT "fermentation_readings_notes_length_check" CHECK (length("fermentation_readings"."notes") <= 10000)
);
--> statement-breakpoint
CREATE TABLE "ingredient_categories" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "ingredient_categories_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" varchar(100) NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ingredient_categories_name_unique" UNIQUE("name"),
	CONSTRAINT "ingredient_categories_description_length_check" CHECK (length("ingredient_categories"."description") <= 5000)
);
--> statement-breakpoint
CREATE TABLE "ingredients" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "ingredients_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text,
	"name" varchar(255) NOT NULL,
	"category_id" integer NOT NULL,
	"description" text,
	"key" varchar(50),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ingredients_description_length_check" CHECK (length("ingredients"."description") <= 5000)
);
--> statement-breakpoint
CREATE TABLE "mead_batches" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "mead_batches_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"description" varchar(500),
	"gallons" numeric NOT NULL,
	"start_date" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_public" boolean DEFAULT false NOT NULL,
	"public_import_count" integer DEFAULT 0 NOT NULL,
	"public_view_count" integer DEFAULT 0 NOT NULL,
	"fermentation_completed" boolean DEFAULT false NOT NULL,
	"fermentation_completed_at" timestamp with time zone,
	"recipe_instructions" text,
	"color" varchar(50),
	"label_url" text,
	"preferred_volume_unit_id" integer,
	"show_in_community" boolean DEFAULT false NOT NULL,
	CONSTRAINT "name_length_check_v2" CHECK (length("mead_batches"."name") <= 50),
	CONSTRAINT "description_length_check" CHECK (length("mead_batches"."description") <= 100),
	CONSTRAINT "recipe_instructions_length_check" CHECK (length("mead_batches"."recipe_instructions") <= 10000),
	CONSTRAINT "label_url_length_check" CHECK (length("mead_batches"."label_url") <= 1000)
);
--> statement-breakpoint
CREATE TABLE "notes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "notes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"batch_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"title" varchar(255),
	"content" text NOT NULL,
	"date" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notes_title_length_check" CHECK (length("notes"."title") <= 255),
	CONSTRAINT "notes_content_length_check" CHECK (length("notes"."content") <= 10000)
);
--> statement-breakpoint
CREATE TABLE "nutrient_additions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "nutrient_additions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"batch_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"ingredient_id" integer NOT NULL,
	"unit_id" integer NOT NULL,
	"amount" numeric NOT NULL,
	"date" timestamp with time zone NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "nutrient_additions_note_length_check" CHECK (length("nutrient_additions"."note") <= 10000)
);
--> statement-breakpoint
CREATE TABLE "ph_readings" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "ph_readings_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"batch_id" integer NOT NULL,
	"date" timestamp with time zone DEFAULT now() NOT NULL,
	"ph_value" numeric NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ph_readings_ph_value_range" CHECK ("ph_readings"."ph_value" >= 0 AND "ph_readings"."ph_value" <= 14),
	CONSTRAINT "ph_readings_notes_length_check" CHECK (length("ph_readings"."notes") <= 10000)
);
--> statement-breakpoint
CREATE TABLE "promo_codes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "promo_codes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"code" varchar(100) NOT NULL,
	"max_redemptions" integer,
	"current_redemptions" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp with time zone,
	"duration_in_days" integer,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "promo_codes_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "promo_redemptions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "promo_redemptions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"promo_code_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"redeemed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reminders" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "reminders_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"batch_id" integer NOT NULL,
	"remind_date" timestamp with time zone NOT NULL,
	"message" text NOT NULL,
	"is_complete" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reminders_message_length_check" CHECK (length("reminders"."message") <= 10000)
);
--> statement-breakpoint
CREATE TABLE "step_feeds" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "step_feeds_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"batch_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"date" timestamp with time zone NOT NULL,
	"pre_feeding_sg" numeric NOT NULL,
	"post_feeding_sg" numeric NOT NULL,
	"volume_change" numeric,
	"volume_change_unit_id" integer,
	"ingredients_note" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "step_feeds_pre_sg_range" CHECK ("step_feeds"."pre_feeding_sg" >= 0.9 AND "step_feeds"."pre_feeding_sg" <= 1.3),
	CONSTRAINT "step_feeds_post_sg_range" CHECK ("step_feeds"."post_feeding_sg" >= 0.9 AND "step_feeds"."post_feeding_sg" <= 1.3),
	CONSTRAINT "step_feeds_post_ge_pre" CHECK ("step_feeds"."post_feeding_sg" >= "step_feeds"."pre_feeding_sg"),
	CONSTRAINT "step_feeds_volume_change_positive" CHECK ("step_feeds"."volume_change" IS NULL OR "step_feeds"."volume_change" >= 0),
	CONSTRAINT "step_feeds_ingredients_note_length_check" CHECK (length("step_feeds"."ingredients_note") <= 1000),
	CONSTRAINT "step_feeds_notes_length_check" CHECK (length("step_feeds"."notes") <= 10000)
);
--> statement-breakpoint
CREATE TABLE "tag_sets" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "tag_sets_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tags" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "tags_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"token" varchar(32) NOT NULL,
	"assigned_batch_id" integer,
	"tag_set_id" integer,
	"recipient_name" varchar(100),
	"personal_note" text,
	"review_text" text,
	"review_created_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"assigned_at" timestamp with time zone,
	CONSTRAINT "tags_token_unique" UNIQUE("token"),
	CONSTRAINT "tags_review_text_length_check" CHECK (length("tags"."review_text") <= 10000),
	CONSTRAINT "tags_personal_note_length_check" CHECK (length("tags"."personal_note") <= 10000)
);
--> statement-breakpoint
CREATE TABLE "tasting_notes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "tasting_notes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"batch_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"date" timestamp with time zone NOT NULL,
	"rating" integer NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasting_notes_notes_length_check" CHECK (length("tasting_notes"."notes") <= 10000)
);
--> statement-breakpoint
CREATE TABLE "temperature_readings" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "temperature_readings_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"batch_id" integer NOT NULL,
	"date" timestamp with time zone DEFAULT now() NOT NULL,
	"temperature" numeric NOT NULL,
	"unit" "temperature_unit" NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "temperature_readings_value_range" CHECK (("temperature_readings"."unit" = 'F' AND "temperature_readings"."temperature" >= 20 AND "temperature_readings"."temperature" <= 140) OR ("temperature_readings"."unit" = 'C' AND "temperature_readings"."temperature" >= -7 AND "temperature_readings"."temperature" <= 60)),
	CONSTRAINT "temperature_readings_notes_length_check" CHECK (length("temperature_readings"."notes") <= 10000)
);
--> statement-breakpoint
CREATE TABLE "units" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "units_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" varchar(50) NOT NULL,
	"abbreviation" varchar(10) NOT NULL,
	"key" varchar(50),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "units_name_unique" UNIQUE("name"),
	CONSTRAINT "units_abbreviation_unique" UNIQUE("abbreviation")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"preferred_volume_unit_id" integer,
	"email_likes_enabled" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
ALTER TABLE "batch_ingredients" ADD CONSTRAINT "batch_ingredients_batch_id_mead_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."mead_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_ingredients" ADD CONSTRAINT "batch_ingredients_ingredient_id_ingredients_id_fk" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_ingredients" ADD CONSTRAINT "batch_ingredients_unit_id_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_likes" ADD CONSTRAINT "batch_likes_batch_id_mead_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."mead_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_likes" ADD CONSTRAINT "batch_likes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_photos" ADD CONSTRAINT "batch_photos_batch_id_mead_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."mead_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_photos" ADD CONSTRAINT "batch_photos_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bottlings" ADD CONSTRAINT "bottlings_batch_id_mead_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."mead_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bottlings" ADD CONSTRAINT "bottlings_unit_id_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bottlings" ADD CONSTRAINT "bottlings_carbonation_type_id_carbonation_types_id_fk" FOREIGN KEY ("carbonation_type_id") REFERENCES "public"."carbonation_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fermentation_readings" ADD CONSTRAINT "fermentation_readings_batch_id_mead_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."mead_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingredients" ADD CONSTRAINT "ingredients_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingredients" ADD CONSTRAINT "ingredients_category_id_ingredient_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."ingredient_categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mead_batches" ADD CONSTRAINT "mead_batches_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mead_batches" ADD CONSTRAINT "mead_batches_preferred_volume_unit_id_units_id_fk" FOREIGN KEY ("preferred_volume_unit_id") REFERENCES "public"."units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_batch_id_mead_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."mead_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nutrient_additions" ADD CONSTRAINT "nutrient_additions_batch_id_mead_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."mead_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nutrient_additions" ADD CONSTRAINT "nutrient_additions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nutrient_additions" ADD CONSTRAINT "nutrient_additions_ingredient_id_ingredients_id_fk" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nutrient_additions" ADD CONSTRAINT "nutrient_additions_unit_id_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."units"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ph_readings" ADD CONSTRAINT "ph_readings_batch_id_mead_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."mead_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promo_redemptions" ADD CONSTRAINT "promo_redemptions_promo_code_id_promo_codes_id_fk" FOREIGN KEY ("promo_code_id") REFERENCES "public"."promo_codes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promo_redemptions" ADD CONSTRAINT "promo_redemptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_batch_id_mead_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."mead_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "step_feeds" ADD CONSTRAINT "step_feeds_batch_id_mead_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."mead_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "step_feeds" ADD CONSTRAINT "step_feeds_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "step_feeds" ADD CONSTRAINT "step_feeds_volume_change_unit_id_units_id_fk" FOREIGN KEY ("volume_change_unit_id") REFERENCES "public"."units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tag_sets" ADD CONSTRAINT "tag_sets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tags" ADD CONSTRAINT "tags_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tags" ADD CONSTRAINT "tags_assigned_batch_id_mead_batches_id_fk" FOREIGN KEY ("assigned_batch_id") REFERENCES "public"."mead_batches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tags" ADD CONSTRAINT "tags_tag_set_id_tag_sets_id_fk" FOREIGN KEY ("tag_set_id") REFERENCES "public"."tag_sets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasting_notes" ADD CONSTRAINT "tasting_notes_batch_id_mead_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."mead_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasting_notes" ADD CONSTRAINT "tasting_notes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "temperature_readings" ADD CONSTRAINT "temperature_readings_batch_id_mead_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."mead_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_preferred_volume_unit_id_units_id_fk" FOREIGN KEY ("preferred_volume_unit_id") REFERENCES "public"."units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ux_one_final_reading" ON "fermentation_readings" USING btree ("batch_id") WHERE "fermentation_readings"."is_final" = true;--> statement-breakpoint
CREATE UNIQUE INDEX "ux_promo_redemptions_user_code" ON "promo_redemptions" USING btree ("promo_code_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ix_tags_token" ON "tags" USING btree ("token");