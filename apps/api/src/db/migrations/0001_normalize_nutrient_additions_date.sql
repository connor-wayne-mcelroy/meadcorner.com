-- Migration: Normalize nutrient_additions date field
-- Rename added_at column to date for consistency with other timeline entries

ALTER TABLE nutrient_additions RENAME COLUMN added_at TO date;

