import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

let client: S3Client | undefined;

function s3() {
  if (process.env.IMAGE_STORAGE !== "s3") return null;
  const bucket = process.env.S3_BUCKET;
  if (!bucket) throw new Error("Falta S3_BUCKET.");
  client ??= new S3Client({
    region: process.env.S3_REGION || "us-east-1",
    endpoint: process.env.S3_ENDPOINT,
    forcePathStyle: Boolean(process.env.S3_ENDPOINT),
  });
  return { client, bucket };
}

function localPath(key: string) {
  if (
    process.env.IMAGE_STORAGE !== "local" ||
    process.env.NODE_ENV === "production" ||
    !/^[a-f0-9-]{36}\.webp$/.test(key)
  ) {
    throw new Error("Configurá el almacenamiento privado de imágenes.");
  }
  return join(process.cwd(), ".local", "images", key);
}

export async function storeImage(key: string, data: Buffer) {
  const remote = s3();
  if (remote) {
    await remote.client.send(
      new PutObjectCommand({
        Bucket: remote.bucket,
        Key: key,
        Body: data,
        ContentType: "image/webp",
      }),
    );
    return;
  }
  const path = localPath(key);
  await mkdir(join(process.cwd(), ".local", "images"), { recursive: true });
  await writeFile(path, data, { flag: "wx" });
}

export async function readImage(key: string) {
  const remote = s3();
  if (!remote) return new Uint8Array(await readFile(localPath(key)));
  const object = await remote.client.send(
    new GetObjectCommand({ Bucket: remote.bucket, Key: key }),
  );
  return object.Body?.transformToByteArray();
}

export async function deleteImage(key: string) {
  const remote = s3();
  if (remote) {
    await remote.client.send(
      new DeleteObjectCommand({ Bucket: remote.bucket, Key: key }),
    );
    return;
  }
  await unlink(localPath(key));
}

export async function cleanImages(keys: string[]) {
  const results = await Promise.allSettled(keys.map(deleteImage));
  for (const result of results)
    if (result.status === "rejected")
      console.error("Wardrobe image cleanup", result.reason);
}
