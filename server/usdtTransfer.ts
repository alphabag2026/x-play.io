/**
 * USDT Auto Transfer Service
 * Polygon 네트워크에서 USDT(ERC-20) 자동 송금
 * 관리자 환급 승인 시 자동으로 사용자 지갑으로 USDT 전송
 */
import { ethers } from "ethers";

// ERC-20 Transfer ABI (minimal)
const ERC20_ABI = [
  "function transfer(address to, uint256 amount) returns (bool)",
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
];

// Polygon USDT Contract Address
const POLYGON_USDT_ADDRESS = "0xc2132D05D31c914a87C6611C10748AEb04B58e8F";

interface TransferResult {
  success: boolean;
  txHash?: string;
  error?: string;
  gasUsed?: string;
  amount?: string;
}

interface TransferConfig {
  rpcUrl: string;
  privateKey: string;
  usdtAddress?: string;
}

// 런타임 캐시: DB에서 로드된 키를 메모리에 저장
let _cachedPrivateKey: string | null = null;
let _cachedRpcUrl: string | null = null;

/**
 * DB에서 복호화된 프라이빗 키를 런타임 캐시에 설정
 */
export function setPrivateKeyFromDb(privateKey: string, rpcUrl: string): void {
  _cachedPrivateKey = privateKey || null;
  _cachedRpcUrl = rpcUrl || null;
}

function getTransferConfig(): TransferConfig | null {
  // 1. 런타임 캐시 (DB 암호화 키) 우선
  const privateKey = _cachedPrivateKey || process.env.PAYOUT_PRIVATE_KEY;
  const rpcUrl = _cachedRpcUrl || process.env.POLYGON_RPC_URL;

  if (!rpcUrl || !privateKey) {
    return null;
  }

  return {
    rpcUrl,
    privateKey,
    usdtAddress: process.env.USDT_CONTRACT_ADDRESS || POLYGON_USDT_ADDRESS,
  };
}

/**
 * USDT 자동 송금 실행
 * @param toAddress 수신자 지갑 주소
 * @param amount USDT 금액 (문자열, 예: "100.50")
 * @returns TransferResult
 */
export async function transferUSDT(
  toAddress: string,
  amount: string
): Promise<TransferResult> {
  const config = getTransferConfig();

  if (!config) {
    return {
      success: false,
      error: "USDT transfer not configured. Set POLYGON_RPC_URL and PAYOUT_PRIVATE_KEY environment variables.",
    };
  }

  try {
    // 주소 유효성 검증
    if (!ethers.isAddress(toAddress)) {
      return { success: false, error: `Invalid wallet address: ${toAddress}` };
    }

    // Provider 및 Wallet 설정
    const provider = new ethers.JsonRpcProvider(config.rpcUrl);
    const wallet = new ethers.Wallet(config.privateKey, provider);

    // USDT 컨트랙트 인스턴스
    const usdtContract = new ethers.Contract(config.usdtAddress!, ERC20_ABI, wallet);

    // Decimals 확인 (Polygon USDT = 6)
    const decimals = await usdtContract.decimals();
    const amountInWei = ethers.parseUnits(amount, decimals);

    // 잔액 확인
    const balance = await usdtContract.balanceOf(wallet.address);
    if (balance < amountInWei) {
      const balanceFormatted = ethers.formatUnits(balance, decimals);
      return {
        success: false,
        error: `Insufficient USDT balance. Required: ${amount}, Available: ${balanceFormatted}`,
      };
    }

    // 가스 추정
    const gasEstimate = await usdtContract.transfer.estimateGas(toAddress, amountInWei);
    const feeData = await provider.getFeeData();

    // 트랜잭션 실행
    const tx = await usdtContract.transfer(toAddress, amountInWei, {
      gasLimit: gasEstimate * BigInt(120) / BigInt(100), // 20% 여유
      maxFeePerGas: feeData.maxFeePerGas,
      maxPriorityFeePerGas: feeData.maxPriorityFeePerGas,
    });

    console.log(`[USDT Transfer] Tx sent: ${tx.hash} | To: ${toAddress} | Amount: ${amount} USDT`);

    // 트랜잭션 확인 대기
    const receipt = await tx.wait(2); // 2 confirmations

    if (receipt && receipt.status === 1) {
      console.log(`[USDT Transfer] Confirmed: ${tx.hash} | Gas used: ${receipt.gasUsed.toString()}`);
      return {
        success: true,
        txHash: tx.hash,
        gasUsed: receipt.gasUsed.toString(),
        amount,
      };
    } else {
      return {
        success: false,
        txHash: tx.hash,
        error: "Transaction failed on-chain",
      };
    }
  } catch (err: any) {
    console.error(`[USDT Transfer] Error:`, err.message);
    return {
      success: false,
      error: err.message || "Unknown transfer error",
    };
  }
}

/**
 * 페이아웃 지갑 잔액 조회
 */
export async function getPayoutWalletBalance(): Promise<{
  usdtBalance: string;
  maticBalance: string;
  address: string;
} | null> {
  const config = getTransferConfig();
  if (!config) return null;

  try {
    const provider = new ethers.JsonRpcProvider(config.rpcUrl);
    const wallet = new ethers.Wallet(config.privateKey, provider);
    const usdtContract = new ethers.Contract(config.usdtAddress!, ERC20_ABI, wallet);

    const decimals = await usdtContract.decimals();
    const usdtBalance = await usdtContract.balanceOf(wallet.address);
    const maticBalance = await provider.getBalance(wallet.address);

    return {
      usdtBalance: ethers.formatUnits(usdtBalance, decimals),
      maticBalance: ethers.formatEther(maticBalance),
      address: wallet.address,
    };
  } catch (err: any) {
    console.error("[USDT Balance] Error:", err.message);
    return null;
  }
}

/**
 * 자동 송금 설정 여부 확인
 */
export function isAutoTransferConfigured(): boolean {
  const hasDbKey = !!(_cachedPrivateKey && _cachedRpcUrl);
  const hasEnvKey = !!(process.env.POLYGON_RPC_URL && process.env.PAYOUT_PRIVATE_KEY);
  return hasDbKey || hasEnvKey;
}
