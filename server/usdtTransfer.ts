/**
 * USDT Auto Transfer Service
 * BNB Smart Chain(BSC)에서 USDT(BEP-20) 자동 송금
 * 관리자 환급 승인 또는 크론잡 자동 배분 시 사용자 지갑으로 USDT 전송
 */
import { ethers } from "ethers";

// BEP-20 Transfer ABI (minimal)
const ERC20_ABI = [
  "function transfer(address to, uint256 amount) returns (bool)",
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
];

// BSC USDT Contract Address (BEP-20 USDT on BNB Smart Chain)
const BSC_USDT_ADDRESS = "0x55d398326f99059fF775485246999027B3197955";

// BSC Mainnet RPC (public fallback)
const BSC_RPC_URL = "https://bsc-dataseed1.binance.org/";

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
  // BSC RPC: DB 캐시 → 환경변수 BSC_RPC_URL → 공개 BSC RPC 폴백
  const rpcUrl = _cachedRpcUrl || process.env.BSC_RPC_URL || BSC_RPC_URL;

  if (!privateKey) {
    return null;
  }

  return {
    rpcUrl,
    privateKey,
    usdtAddress: process.env.USDT_CONTRACT_ADDRESS || BSC_USDT_ADDRESS,
  };
}

/**
 * BSC USDT 자동 송금 실행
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
      error: "USDT transfer not configured. Set PAYOUT_PRIVATE_KEY environment variable.",
    };
  }

  try {
    // 주소 유효성 검증
    if (!ethers.isAddress(toAddress)) {
      return { success: false, error: `Invalid wallet address: ${toAddress}` };
    }

    // BSC Provider 및 Wallet 설정
    const provider = new ethers.JsonRpcProvider(config.rpcUrl);
    const wallet = new ethers.Wallet(config.privateKey, provider);

    // BSC USDT 컨트랙트 인스턴스
    const usdtContract = new ethers.Contract(config.usdtAddress!, ERC20_ABI, wallet);

    // Decimals 확인 (BSC USDT = 18)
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

    // 가스 추정 (BSC는 gasPrice 방식 사용)
    const gasEstimate = await usdtContract.transfer.estimateGas(toAddress, amountInWei);
    const feeData = await provider.getFeeData();

    // BSC 트랜잭션 실행 (EIP-1559 미지원 → gasPrice 사용)
    const tx = await usdtContract.transfer(toAddress, amountInWei, {
      gasLimit: gasEstimate * BigInt(120) / BigInt(100), // 20% 여유
      gasPrice: feeData.gasPrice, // BSC는 gasPrice 방식
    });

    console.log(`[BSC USDT Transfer] Tx sent: ${tx.hash} | To: ${toAddress} | Amount: ${amount} USDT`);

    // 트랜잭션 확인 대기 (BSC는 3 confirmations 권장)
    const receipt = await tx.wait(3);

    if (receipt && receipt.status === 1) {
      console.log(`[BSC USDT Transfer] Confirmed: ${tx.hash} | Gas used: ${receipt.gasUsed.toString()}`);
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
    console.error(`[BSC USDT Transfer] Error:`, err.message);
    return {
      success: false,
      error: err.message || "Unknown transfer error",
    };
  }
}

/**
 * 페이아웃 지갑 잔액 조회 (BSC)
 */
export async function getPayoutWalletBalance(): Promise<{
  usdtBalance: string;
  bnbBalance: string;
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
    const bnbBalance = await provider.getBalance(wallet.address);

    return {
      usdtBalance: ethers.formatUnits(usdtBalance, decimals),
      bnbBalance: ethers.formatEther(bnbBalance),
      address: wallet.address,
    };
  } catch (err: any) {
    console.error("[BSC USDT Balance] Error:", err.message);
    return null;
  }
}

/**
 * 자동 송금 설정 여부 확인
 */
export function isAutoTransferConfigured(): boolean {
  const hasDbKey = !!(_cachedPrivateKey && _cachedRpcUrl);
  const hasEnvKey = !!(process.env.PAYOUT_PRIVATE_KEY);
  return hasDbKey || hasEnvKey;
}

/**
 * BSC BscScan 트랜잭션 URL 생성
 */
export function getBscScanUrl(txHash: string): string {
  return `https://bscscan.com/tx/${txHash}`;
}
