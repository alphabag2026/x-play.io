/**
 * 서버 시작 시 DB에서 암호화된 프라이빗 키를 로드하여 런타임 캐시에 설정
 */
import { getDb } from "./db";
import { systemSettings } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { decryptData } from "./encryption";
import { setPrivateKeyFromDb } from "./usdtTransfer";

export async function initSecureConfig(): Promise<void> {
  try {
    const db = await getDb();
    if (!db) {
      console.log("[SecureConfig] DB not available, skipping encrypted key load");
      return;
    }

    // DB에서 암호화된 프라이빗 키 로드
    const [encryptedKeyRow] = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.key, "encrypted_payout_private_key"));

    if (!encryptedKeyRow?.value) {
      console.log("[SecureConfig] No encrypted payout key found in DB, using env fallback");
      return;
    }

    // 복호화
    const decryptedKey = decryptData(encryptedKeyRow.value);

    // RPC URL 로드
    const [rpcRow] = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.key, "polygon_rpc_url"));

    const rpcUrl = rpcRow?.value || process.env.BSC_RPC_URL || process.env.POLYGON_RPC_URL || "";

    // 런타임 캐시에 설정
    setPrivateKeyFromDb(decryptedKey, rpcUrl);
    console.log("[SecureConfig] Encrypted payout key loaded from DB successfully");
  } catch (error) {
    console.error("[SecureConfig] Failed to load encrypted key from DB:", error);
  }
}
