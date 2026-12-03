import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function getKey() {
  const value = process.env.SENSORIAL_SETTINGS_ENCRYPTION_KEY;
  if (!value || !/^[\da-f]{64}$/i.test(value)) {
    throw new Error("Configure SENSORIAL_SETTINGS_ENCRYPTION_KEY como 64 caracteres hexadecimais no servidor.");
  }
  return Buffer.from(value, "hex");
}

export function encryptSettings(value: unknown) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return `v1:${iv.toString("base64")}:${cipher.getAuthTag().toString("base64")}:${ciphertext.toString("base64")}`;
}

export function decryptSettings<T>(value: string | null | undefined): T {
  if (!value) return {} as T;
  const [version, ivText, tagText, bodyText] = value.split(":");
  if (version !== "v1" || !ivText || !tagText || !bodyText) throw new Error("Formato de credenciais inválido.");
  const decipher = createDecipheriv("aes-256-gcm", getKey(), Buffer.from(ivText, "base64"));
  decipher.setAuthTag(Buffer.from(tagText, "base64"));
  const text = Buffer.concat([decipher.update(Buffer.from(bodyText, "base64")), decipher.final()]).toString("utf8");
  return JSON.parse(text) as T;
}
