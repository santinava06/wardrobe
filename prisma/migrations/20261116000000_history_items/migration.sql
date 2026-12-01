-- Record the garments that belonged to each outfit when a use was saved.
ALTER TABLE "OutfitHistory" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "OutfitHistory" ALTER COLUMN "updatedAt" DROP DEFAULT;
CREATE UNIQUE INDEX "OutfitHistory_userId_id_key" ON "OutfitHistory"("userId", "id");

CREATE TABLE "OutfitHistoryItem" (
  "userId" TEXT NOT NULL,
  "historyId" TEXT NOT NULL,
  "clothingItemId" TEXT NOT NULL,
  CONSTRAINT "OutfitHistoryItem_pkey" PRIMARY KEY ("historyId", "clothingItemId")
);

CREATE INDEX "OutfitHistoryItem_userId_clothingItemId_idx" ON "OutfitHistoryItem"("userId", "clothingItemId");

ALTER TABLE "OutfitHistoryItem" ADD CONSTRAINT "OutfitHistoryItem_userId_historyId_fkey"
  FOREIGN KEY ("userId", "historyId") REFERENCES "OutfitHistory"("userId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OutfitHistoryItem" ADD CONSTRAINT "OutfitHistoryItem_userId_clothingItemId_fkey"
  FOREIGN KEY ("userId", "clothingItemId") REFERENCES "ClothingItem"("userId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Existing records can only be backfilled from the outfit's current contents.
INSERT INTO "OutfitHistoryItem" ("userId", "historyId", "clothingItemId")
SELECT h."userId", h."id", i."clothingItemId"
FROM "OutfitHistory" h
JOIN "OutfitItem" i ON i."userId" = h."userId" AND i."outfitId" = h."outfitId";
