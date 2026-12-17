-- The `slug` column was replaced by plan `id` references in the Prisma
-- schema, but the column was never dropped from the database. Since the
-- generated client doesn't know about it, inserts failed with a null
-- constraint violation ("slug" is NOT NULL with no default).
-- The plans table is empty and slug is unused in application code.
ALTER TABLE "plans" DROP COLUMN "slug";