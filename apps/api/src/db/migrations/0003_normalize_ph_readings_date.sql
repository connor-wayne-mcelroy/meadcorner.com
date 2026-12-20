-- Migration: Normalize ph_readings date field
-- Rename reading_date column to date for consistency with other timeline entries

ALTER TABLE ph_readings RENAME COLUMN reading_date TO date;

