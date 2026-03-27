/**
 * AES-256-GCM 암호화/복호화 유틸리티
 * 프라이빗 키 등 민감한 데이터를 DB에 안전하게 저장하기 위한 모듈
 */
import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16;
const TAG_LENGTH = 16;
const SALT_LENGTH = 32;
const KEY_ITERATIONS = 100000;
const KEY_LENGTH = 32;

/**
 * 마스터 키에서 파생 키 생성 (PBKDF2)
 */
function deriveKey(masterKey: string, salt: Buffer): Buffer {
  return crypto.pbkdf2Sync(masterKey, salt, KEY_ITERATIONS, KEY_LENGTH, "sha256");
}

/**
 * 마스터 키 가져오기 (JWT_SECRET 기반)
 */
function getMasterKey(): string {
  const key = process.env.JWT_SECRET;
  if (!key) {
    throw new Error("JWT_SECRET is required for encryption operations");
  }
  return key;
}

/**
 * 평문을 AES-256-GCM으로 암호화
 * 반환: salt:iv:tag:ciphertext (hex 인코딩)
 */
export function encryptData(plaintext: string): string {
  const masterKey = getMasterKey();
  const salt = crypto.randomBytes(SALT_LENGTH);
  const derivedKey = deriveKey(masterKey, salt);
  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(ALGORITHM, derivedKey, iv);
  let encrypted = cipher.update(plaintext, "utf8", "hex");
  encrypted += cipher.final("hex");
  const tag = cipher.getAuthTag();

  return [
    salt.toString("hex"),
    iv.toString("hex"),
    tag.toString("hex"),
    encrypted,
  ].join(":");
}

/**
 * AES-256-GCM 복호화
 * 입력: salt:iv:tag:ciphertext (hex 인코딩)
 */
export function decryptData(encryptedData: string): string {
  const masterKey = getMasterKey();
  const parts = encryptedData.split(":");

  if (parts.length !== 4) {
    throw new Error("Invalid encrypted data format");
  }

  const [saltHex, ivHex, tagHex, ciphertext] = parts;
  const salt = Buffer.from(saltHex, "hex");
  const iv = Buffer.from(ivHex, "hex");
  const tag = Buffer.from(tagHex, "hex");
  const derivedKey = deriveKey(masterKey, salt);

  const decipher = crypto.createDecipheriv(ALGORITHM, derivedKey, iv);
  decipher.setAuthTag(tag);
  let decrypted = decipher.update(ciphertext, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}

/**
 * 프라이빗 키 마스킹 (앞 6자 + ... + 뒤 4자)
 */
export function maskPrivateKey(key: string): string {
  if (key.length <= 10) return "****";
  return key.substring(0, 6) + "..." + key.substring(key.length - 4);
}

/**
 * 암호화된 데이터인지 확인 (salt:iv:tag:ciphertext 형식)
 */
export function isEncrypted(data: string): boolean {
  const parts = data.split(":");
  return parts.length === 4 && parts[0].length === SALT_LENGTH * 2;
}
