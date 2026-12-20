-- Data repair: batch ingredients and nutrient additions that point at another
-- user's private ingredient (from batch imports, and writes made before the
-- ingredient ownership checks). Each batch owner gets their own copy of the
-- ingredient, matched or created by name and category, and the rows are
-- repointed at it. Shared ingredients (user_id IS NULL) are left alone. The
-- description isn't copied: the batch owner could never see it. A row whose
-- match disappeared mid-migration (a concurrent rename) is skipped rather than
-- nulled; rerunning these statements is safe and picks it up.
INSERT INTO "ingredients" ("user_id", "name", "category_id")
SELECT DISTINCT ON (refs.owner_id, i.name, i.category_id) refs.owner_id, i.name, i.category_id
FROM (
  SELECT b.user_id AS owner_id, bi.ingredient_id
  FROM "batch_ingredients" bi JOIN "mead_batches" b ON b.id = bi.batch_id
  UNION
  SELECT b.user_id, na.ingredient_id
  FROM "nutrient_additions" na JOIN "mead_batches" b ON b.id = na.batch_id
) refs
JOIN "ingredients" i ON i.id = refs.ingredient_id
WHERE i.user_id IS NOT NULL
  AND i.user_id <> refs.owner_id
  AND NOT EXISTS (
    SELECT 1 FROM "ingredients" o
    WHERE o.user_id = refs.owner_id AND o.name = i.name AND o.category_id = i.category_id
  )
ORDER BY refs.owner_id, i.name, i.category_id, i.id;
--> statement-breakpoint
UPDATE "batch_ingredients" bi
SET ingredient_id = (
  SELECT o.id FROM "ingredients" o
  WHERE o.user_id = b.user_id AND o.name = i.name AND o.category_id = i.category_id
  ORDER BY o.id
  LIMIT 1
)
FROM "mead_batches" b, "ingredients" i
WHERE b.id = bi.batch_id
  AND i.id = bi.ingredient_id
  AND i.user_id IS NOT NULL
  AND i.user_id <> b.user_id
  AND EXISTS (
    SELECT 1 FROM "ingredients" o
    WHERE o.user_id = b.user_id AND o.name = i.name AND o.category_id = i.category_id
  );
--> statement-breakpoint
UPDATE "nutrient_additions" na
SET ingredient_id = (
  SELECT o.id FROM "ingredients" o
  WHERE o.user_id = b.user_id AND o.name = i.name AND o.category_id = i.category_id
  ORDER BY o.id
  LIMIT 1
)
FROM "mead_batches" b, "ingredients" i
WHERE b.id = na.batch_id
  AND i.id = na.ingredient_id
  AND i.user_id IS NOT NULL
  AND i.user_id <> b.user_id
  AND EXISTS (
    SELECT 1 FROM "ingredients" o
    WHERE o.user_id = b.user_id AND o.name = i.name AND o.category_id = i.category_id
  );
