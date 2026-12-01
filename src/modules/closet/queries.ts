import { db } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";

const include = {
  category: {
    select: {
      id: true,
      name: true,
      parentId: true,
      parent: { select: { name: true } },
    },
  },
  images: {
    select: { id: true, position: true },
    orderBy: { position: "asc" },
  },
} satisfies Prisma.ClothingItemInclude;

export type Clothing = Prisma.ClothingItemGetPayload<{
  include: typeof include;
}>;
export type Filters = Record<string, string | string[] | undefined>;
export type ClosetCategory = Awaited<ReturnType<typeof categories>>[number];
export const listingPageSize = 24;

function value(filters: Filters, key: string) {
  const input = filters[key];
  return typeof input === "string" ? input.slice(0, 120).trim() : "";
}

export function listClothing(
  userId: string,
  filters: Filters = {},
  favorites = false,
  take?: number,
) {
  const categoryId = value(filters, "category");
  const q = value(filters, "q");
  const color = value(filters, "color");
  const season = value(filters, "season");
  const style = value(filters, "style");
  const sort = value(filters, "sort");
  const orderBy: Prisma.ClothingItemOrderByWithRelationInput =
    sort === "name"
      ? { name: "asc" }
      : { createdAt: sort === "oldest" ? "asc" : "desc" };
  return db().clothingItem.findMany({
    where: {
      userId,
      ...(favorites && { isFavorite: true }),
      ...(categoryId && {
        OR: [{ categoryId }, { category: { parentId: categoryId } }],
      }),
      ...(q && { name: { contains: q, mode: "insensitive" } }),
      ...(color && { primaryColor: color }),
      ...(season && { season }),
      ...(style && { style }),
    },
    orderBy: [orderBy, { id: "asc" }],
    include,
    take,
  });
}

export async function listClothingPage(
  userId: string,
  filters: Filters = {},
  favorites = false,
  page = 1,
) {
  const categoryId = value(filters, "category");
  const q = value(filters, "q");
  const color = value(filters, "color");
  const season = value(filters, "season");
  const style = value(filters, "style");
  const sort = value(filters, "sort");
  const where: Prisma.ClothingItemWhereInput = {
    userId,
    ...(favorites && { isFavorite: true }),
    ...(categoryId && {
      OR: [{ categoryId }, { category: { parentId: categoryId } }],
    }),
    ...(q && { name: { contains: q, mode: "insensitive" } }),
    ...(color && { primaryColor: color }),
    ...(season && { season }),
    ...(style && { style }),
  };
  const orderBy: Prisma.ClothingItemOrderByWithRelationInput =
    sort === "name"
      ? { name: "asc" }
      : { createdAt: sort === "oldest" ? "asc" : "desc" };
  const total = await db().clothingItem.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / listingPageSize));
  const currentPage = Math.min(Math.max(1, page), pageCount);
  const items = await db().clothingItem.findMany({
    where,
    orderBy: [orderBy, { id: "asc" }],
    include,
    skip: (currentPage - 1) * listingPageSize,
    take: listingPageSize,
  });
  return { items, total, page: currentPage, pageCount };
}

const recommendationSelect = {
  id: true,
  name: true,
  season: true,
  style: true,
  occasion: true,
  status: true,
  category: { select: { name: true, parent: { select: { name: true } } } },
  images: { select: { id: true }, orderBy: { position: "asc" }, take: 1 },
} satisfies Prisma.ClothingItemSelect;

export type RecommendationClothing = Prisma.ClothingItemGetPayload<{
  select: typeof recommendationSelect;
}>;

export function recommendationClothing(userId: string) {
  return db().clothingItem.findMany({
    where: { userId, status: "AVAILABLE" },
    select: recommendationSelect,
  });
}

export function getClothing(userId: string, id: string) {
  return db().clothingItem.findUnique({
    where: { userId_id: { userId, id } },
    include,
  });
}

export function categories(userId: string) {
  return db().category.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      parentId: true,
      parent: { select: { name: true } },
    },
  });
}

export async function closetStyles(userId: string) {
  const items = await db().clothingItem.findMany({
    where: { userId },
    distinct: ["style"],
    select: { style: true },
    orderBy: { style: "asc" },
  });
  return items.map(({ style }) => style);
}
