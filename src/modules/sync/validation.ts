import { z } from "zod";
import { itemSchema } from "@/modules/closet/validation";

const picture = z.object({
  id: z.uuid(),
  source: z.enum(["server", "new"]),
  crop: z.boolean().optional(),
});
const common = {
  operationId: z.uuid(),
  userId: z.uuid(),
  entityId: z.uuid(),
  baseUpdatedAt: z.iso.datetime().nullable(),
};
export const syncSchema = z.discriminatedUnion("kind", [
  z.object({
    ...common,
    kind: z.literal("clothing"),
    values: itemSchema,
    images: z.array(picture).min(1).max(5),
  }),
  z.object({
    ...common,
    kind: z.literal("outfit"),
    values: z.object({
      name: z.string().trim().min(2).max(100),
      description: z.string().trim().max(1200),
      occasion: z.string().trim().max(100),
      season: z.string().trim().max(80),
      style: z.string().trim().max(80),
      itemIds: z.array(z.uuid()).min(1).max(50),
      cover: z.enum(["keep", "remove", "new"]),
    }),
  }),
]);
