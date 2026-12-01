import sharp from "sharp";
import { acceptedTypes, maxImageBytes } from "@/modules/closet/validation";
import { UserError } from "./errors";

async function source(file: File) {
  if (
    !acceptedTypes.includes(file.type) ||
    file.size > maxImageBytes ||
    !file.size
  ) {
    throw new UserError("Elegí una foto JPEG, PNG o WebP de hasta 10 MB.");
  }
  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    const photo = sharp(bytes, {
      limitInputPixels: 36_000_000,
    });
    const { format, pages, width, height } = await photo.metadata();
    if (
      !format ||
      !["jpeg", "png", "webp"].includes(format) ||
      (pages ?? 1) > 1 ||
      !width ||
      !height
    )
      throw new Error("Formato inválido");
    return { bytes, width: width!, height: height! };
  } catch {
    throw new UserError("No pudimos procesar la foto. Probá con otra imagen.");
  }
}

export async function optimizeImage(file: File, square: boolean) {
  const { bytes, width, height } = await source(file);
  const size = square ? Math.min(1280, width, height) : 1280;
  return sharp(bytes)
    .rotate()
    .resize(size, size, {
      fit: square ? "cover" : "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer();
}

export async function optimizeClothingImages(file: File, square: boolean) {
  const { bytes, width, height } = await source(file);
  const size = square ? Math.min(1280, width, height) : 1280;
  const original = await sharp(bytes)
    .rotate()
    .resize(size, size, {
      fit: square ? "cover" : "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer();
  const thumbnail = await sharp(bytes)
    .rotate()
    .resize(420, 525, { fit: "cover", withoutEnlargement: true })
    .webp({ quality: 72 })
    .toBuffer();
  return { original, thumbnail };
}
