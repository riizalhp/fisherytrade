-- AlterTable
ALTER TABLE "warehouses" ADD COLUMN "images" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- Backfill existing single imageUrl into images array
UPDATE "warehouses"
SET "images" = ARRAY["imageUrl"]
WHERE "imageUrl" IS NOT NULL AND "imageUrl" <> '' AND cardinality("images") = 0;
