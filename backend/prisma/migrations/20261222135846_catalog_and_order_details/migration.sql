-- AlterTable
ALTER TABLE "order_items" ADD COLUMN     "details" JSONB NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "is_featured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "short_description" VARCHAR(300);

-- CreateIndex
CREATE INDEX "products_is_featured_idx" ON "products"("is_featured");
