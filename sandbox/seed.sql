INSERT INTO units (name, abbreviation, key) VALUES
  ('Gallons','gal','gallons'), ('Liters','L','liters'), ('Milliliters','mL','milliliters'),
  ('Pounds','lb','pounds'), ('Ounces','oz','ounces'), ('Grams','g','grams'),
  ('Kilograms','kg','kilograms'), ('Teaspoons','tsp','teaspoons'),
  ('Tablespoons','tbsp','tablespoons'), ('Fluid ounces','fl oz','fluid_ounces')
ON CONFLICT DO NOTHING;
INSERT INTO ingredient_categories (name) VALUES
  ('Honey'), ('Yeast'), ('Fruit'), ('Water'), ('Nutrients'), ('Other')
ON CONFLICT DO NOTHING;
INSERT INTO carbonation_types (name) VALUES ('Still'), ('Sparkling') ON CONFLICT DO NOTHING;

-- Shared defaults for new installations. Preserve existing catalogs and user-owned entries.
INSERT INTO ingredients (name, key, category_id)
SELECT starter.name, starter.key, category.id
FROM (VALUES
  ('Honey', 'honey', 'Honey'),
  ('Apple juice', 'applejuice', 'Fruit'),
  ('Blueberries', 'blueberries', 'Fruit'),
  ('Cinnamon stick', 'cinnamonstick', 'Other')
) AS starter(name, key, category)
JOIN ingredient_categories category ON category.name = starter.category
WHERE NOT EXISTS (
  SELECT 1 FROM ingredients existing
  WHERE existing.user_id IS NULL AND lower(existing.key) = starter.key
);
