ALTER TABLE "products"
  ADD COLUMN IF NOT EXISTS "storageType" TEXT NOT NULL DEFAULT 'Cold Storage',
  ADD COLUMN IF NOT EXISTS "storageRequirement" TEXT;

ALTER TABLE "warehouses"
  ADD COLUMN IF NOT EXISTS "storageTypes" TEXT[] NOT NULL DEFAULT ARRAY['Cold Storage']::TEXT[],
  ADD COLUMN IF NOT EXISTS "storageCondition" TEXT,
  ADD COLUMN IF NOT EXISTS "capacityKg" INTEGER;
