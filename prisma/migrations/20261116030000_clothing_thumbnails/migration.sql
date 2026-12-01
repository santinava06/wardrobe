ALTER TABLE "ClothingImage" ADD COLUMN "thumbnailKey" TEXT;
CREATE UNIQUE INDEX "ClothingImage_thumbnailKey_key" ON "ClothingImage"("thumbnailKey");
