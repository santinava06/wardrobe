import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, key) => (error ? reject(error) : resolve(key)),
    );
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + (await derive(password, salt)).toString("hex");
}

export async function verifyPassword(password: string, hash?: string) {
  const [salt, encoded] = (
    hash ?? "00000000000000000000000000000000:" + "0".repeat(128)
  ).split(":");
  const key = await derive(password, salt);
  const expected = Buffer.from(encoded, "hex");
  return (
    Boolean(hash) &&
    expected.length === key.length &&
    timingSafeEqual(expected, key)
  );
}
