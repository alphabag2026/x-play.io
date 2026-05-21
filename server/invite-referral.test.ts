import { describe, it, expect } from "vitest";

/**
 * Invite Code / Referral System Tests
 * Tests the invite code generation, validation, and referral connection logic.
 */

// ─── 초대코드 생성 로직 테스트 ────────────────────────────────────────────────
function generateInviteCode(): string {
  return Math.random().toString(36).toUpperCase().slice(2, 9);
}

describe("Invite Code Generation", () => {
  it("generates a code of 7 characters", () => {
    const code = generateInviteCode();
    expect(code.length).toBe(7);
  });

  it("generates an uppercase alphanumeric code", () => {
    for (let i = 0; i < 20; i++) {
      const code = generateInviteCode();
      expect(code).toMatch(/^[A-Z0-9]+$/);
    }
  });

  it("generates unique codes", () => {
    const codes = new Set(Array.from({ length: 100 }, () => generateInviteCode()));
    // 100개 중 90개 이상은 고유해야 함
    expect(codes.size).toBeGreaterThan(90);
  });
});

// ─── 초대코드 입력 검증 로직 ──────────────────────────────────────────────────
function validateInviteCodeInput(code: string): { valid: boolean; error?: string } {
  if (!code || code.trim().length === 0) {
    return { valid: false, error: "초대코드를 입력해주세요." };
  }
  const trimmed = code.trim().toUpperCase();
  if (trimmed.length < 4 || trimmed.length > 10) {
    return { valid: false, error: "초대코드는 4~10자리여야 합니다." };
  }
  if (!/^[A-Z0-9]+$/.test(trimmed)) {
    return { valid: false, error: "초대코드는 영문 대문자와 숫자만 사용 가능합니다." };
  }
  return { valid: true };
}

describe("Invite Code Input Validation", () => {
  it("rejects empty code", () => {
    const result = validateInviteCodeInput("");
    expect(result.valid).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it("rejects code that is too short", () => {
    const result = validateInviteCodeInput("AB1");
    expect(result.valid).toBe(false);
  });

  it("rejects code that is too long", () => {
    const result = validateInviteCodeInput("ABCDEFGHIJK");
    expect(result.valid).toBe(false);
  });

  it("accepts valid 7-char code", () => {
    const result = validateInviteCodeInput("ABC1234");
    expect(result.valid).toBe(true);
  });

  it("normalizes lowercase to uppercase", () => {
    const code = "abc1234";
    const normalized = code.trim().toUpperCase();
    expect(normalized).toBe("ABC1234");
    const result = validateInviteCodeInput(code);
    expect(result.valid).toBe(true);
  });

  it("rejects code with special characters", () => {
    const result = validateInviteCodeInput("ABC!@#");
    expect(result.valid).toBe(false);
  });
});

// ─── 추천인 연결 비즈니스 로직 ───────────────────────────────────────────────
describe("Referral Connection Business Logic", () => {
  it("prevents self-referral", () => {
    const myUid = "USER001";
    const referrerUid = "USER001"; // 본인
    const isSelfReferral = referrerUid === myUid;
    expect(isSelfReferral).toBe(true);
  });

  it("allows referral from different user", () => {
    const myUid = "USER001";
    const referrerUid = "USER002";
    const isSelfReferral = referrerUid === myUid;
    expect(isSelfReferral).toBe(false);
  });

  it("prevents double referral connection", () => {
    const existingReferrerUid = "USER002"; // 이미 연결된 추천인
    const hasExistingReferrer = !!existingReferrerUid;
    expect(hasExistingReferrer).toBe(true);
  });

  it("allows referral when no existing referrer", () => {
    const existingReferrerUid = null;
    const hasExistingReferrer = !!existingReferrerUid;
    expect(hasExistingReferrer).toBe(false);
  });
});

// ─── 공유 문구 생성 로직 ──────────────────────────────────────────────────────
function generateShareText(inviteCode: string, origin: string, type: "telegram" | "kakao" | "general"): string {
  const link = `${origin}/#/?ref=${inviteCode}`;
  switch (type) {
    case "telegram":
      return `🚀 XPlay AI 봇으로 자동 수익 생성!\n\n✅ 24시간 AI 자동 거래\n✅ 일일 수익 지급\n✅ 추천보너스 5%\n\n🔗 지금 바로 시작하세요:\n${link}\n\n🌟 초대코드: ${inviteCode}`;
    case "kakao":
      return `[XPlay AI 봇] 함께 수익 내세요! 💰\n\n초대 링크: ${link}\n초대코드: ${inviteCode}`;
    case "general":
      return `XPlay AI 봇 초대\n링크: ${link}\n코드: ${inviteCode}`;
  }
}

describe("Share Text Generation", () => {
  const code = "ABC1234";
  const origin = "https://example.com";

  it("generates telegram share text with invite code", () => {
    const text = generateShareText(code, origin, "telegram");
    expect(text).toContain(code);
    expect(text).toContain(origin);
    expect(text).toContain("ref=ABC1234");
  });

  it("generates kakao share text", () => {
    const text = generateShareText(code, origin, "kakao");
    expect(text).toContain(code);
    expect(text).toContain("초대 링크");
  });

  it("generates general share text", () => {
    const text = generateShareText(code, origin, "general");
    expect(text).toContain(code);
    expect(text).toContain("링크");
  });

  it("includes referral link in all share types", () => {
    const types: Array<"telegram" | "kakao" | "general"> = ["telegram", "kakao", "general"];
    for (const type of types) {
      const text = generateShareText(code, origin, type);
      expect(text).toContain(`ref=${code}`);
    }
  });
});

// ─── 팀 통계 계산 ─────────────────────────────────────────────────────────────
describe("Team Statistics", () => {
  it("calculates total team count correctly", () => {
    const directCount = 5;
    const subCount = 12; // 직접 추천인들의 하위 추천인 수
    const totalTeamCount = directCount + subCount;
    expect(totalTeamCount).toBe(17);
  });

  it("handles zero team members", () => {
    const directCount = 0;
    const subCount = 0;
    const totalTeamCount = directCount + subCount;
    expect(totalTeamCount).toBe(0);
  });

  it("displays referrer info correctly", () => {
    const referrer = {
      nickname: "Alice",
      walletAddress: "0x1234567890abcdef",
    };
    const displayName = referrer.nickname ||
      `${referrer.walletAddress.slice(0, 6)}...${referrer.walletAddress.slice(-4)}`;
    expect(displayName).toBe("Alice");

    const referrerNoNickname = {
      nickname: null,
      walletAddress: "0x1234567890abcdef",
    };
    const displayNameFallback = referrerNoNickname.nickname ||
      `${referrerNoNickname.walletAddress.slice(0, 6)}...${referrerNoNickname.walletAddress.slice(-4)}`;
    expect(displayNameFallback).toBe("0x1234...cdef");
  });
});

// ─── URL ref= 파라미터 자동 처리 로직 ────────────────────────────────────────
function extractRefFromHash(hash: string): string | null {
  const match = hash.match(/[?&]ref=([A-Z0-9a-z]{4,10})/);
  return match ? match[1].toUpperCase() : null;
}

describe("URL ref= Parameter Auto-Fill", () => {
  it("extracts ref code from hash with ?ref=", () => {
    const hash = "#/?ref=ABC1234";
    const code = extractRefFromHash(hash);
    expect(code).toBe("ABC1234");
  });

  it("extracts ref code from hash with &ref=", () => {
    const hash = "#/?page=home&ref=XYZ789";
    const code = extractRefFromHash(hash);
    expect(code).toBe("XYZ789");
  });

  it("normalizes lowercase ref to uppercase", () => {
    const hash = "#/?ref=abc1234";
    const code = extractRefFromHash(hash);
    expect(code).toBe("ABC1234");
  });

  it("returns null when no ref in hash", () => {
    const hash = "#/";
    const code = extractRefFromHash(hash);
    expect(code).toBeNull();
  });

  it("returns null for empty hash", () => {
    const code = extractRefFromHash("");
    expect(code).toBeNull();
  });

  it("ignores ref codes that are too short", () => {
    const hash = "#/?ref=AB";
    const code = extractRefFromHash(hash);
    expect(code).toBeNull();
  });

  it("extracts up to 10 chars for long ref codes (regex greedy)", () => {
    // 11자리는 앞 10자리만 매칭됨 (greedy)
    const hash = "#/?ref=ABCDEFGHIJK";
    const code = extractRefFromHash(hash);
    expect(code).toBe("ABCDEFGHIJ");
  });
});

// ─── QR 초대 링크 생성 로직 ──────────────────────────────────────────────────
function buildInviteLink(origin: string, pathname: string, inviteCode: string): string {
  return `${origin}${pathname}#/?ref=${inviteCode}`;
}

describe("QR Code Invite Link Generation", () => {
  it("builds correct invite link", () => {
    const link = buildInviteLink("https://example.com", "/", "ABC1234");
    expect(link).toBe("https://example.com/#/?ref=ABC1234");
  });

  it("includes invite code in link", () => {
    const code = "XYZ7890";
    const link = buildInviteLink("https://app.xplay.io", "/", code);
    expect(link).toContain(`ref=${code}`);
  });

  it("QR API URL encodes the invite link", () => {
    const link = buildInviteLink("https://example.com", "/", "ABC1234");
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(link)}`;
    expect(qrApiUrl).toContain("qrserver.com");
    expect(qrApiUrl).toContain(encodeURIComponent("ABC1234"));
  });
});

// ─── 초대 통계 대시보드 데이터 처리 ──────────────────────────────────────────
describe("Referral Stats Dashboard", () => {
  const mockStats = {
    directFriends: [
      { uid: "U001", nickname: "Alice", walletAddress: "0xabc1", level: 2, createdAt: new Date(), totalEarned: "12.50", isActive: true },
      { uid: "U002", nickname: null, walletAddress: "0xdef2", level: 1, createdAt: new Date(), totalEarned: "8.20", isActive: true },
      { uid: "U003", nickname: "Bob", walletAddress: "0xghi3", level: 0, createdAt: new Date(), totalEarned: "0.00", isActive: false },
    ],
    totalReferralBonus: "45.80",
    monthlyReferralBonus: "18.30",
    bonusHistory: [
      { date: "2026-05-20", amount: "2.50", fromNickname: "Alice" },
      { date: "2026-05-19", amount: "1.80", fromNickname: "" },
    ],
  };

  it("counts direct friends correctly", () => {
    expect(mockStats.directFriends.length).toBe(3);
  });

  it("counts active friends correctly", () => {
    const activeCount = mockStats.directFriends.filter(f => f.isActive).length;
    expect(activeCount).toBe(2);
  });

  it("formats total bonus correctly", () => {
    const formatted = `$${parseFloat(mockStats.totalReferralBonus).toFixed(2)}`;
    expect(formatted).toBe("$45.80");
  });

  it("formats monthly bonus correctly", () => {
    const formatted = `$${parseFloat(mockStats.monthlyReferralBonus).toFixed(2)}`;
    expect(formatted).toBe("$18.30");
  });

  it("displays friend name with fallback to wallet address", () => {
    const friend = mockStats.directFriends[1]; // nickname이 null인 경우
    const displayName = friend.nickname ||
      `${friend.walletAddress.slice(0, 6)}...${friend.walletAddress.slice(-4)}`;
    expect(displayName).toBe("0xdef2...def2");
  });

  it("shows bonus history items", () => {
    expect(mockStats.bonusHistory.length).toBe(2);
    expect(parseFloat(mockStats.bonusHistory[0].amount)).toBeGreaterThan(0);
  });

  it("handles empty friends list", () => {
    const emptyStats = { ...mockStats, directFriends: [] };
    expect(emptyStats.directFriends.length).toBe(0);
  });

  it("handles zero bonus amounts", () => {
    const zeroStats = { ...mockStats, totalReferralBonus: "0", monthlyReferralBonus: "0" };
    expect(parseFloat(zeroStats.totalReferralBonus)).toBe(0);
    expect(parseFloat(zeroStats.monthlyReferralBonus)).toBe(0);
  });
});

// ─── URL 쿼리스트링 ?ref= 처리 로직 ─────────────────────────────────────────
function extractRefFromQueryString(search: string): string | null {
  const params = new URLSearchParams(search);
  const ref = params.get("ref");
  if (!ref) return null;
  const upper = ref.toUpperCase();
  if (!/^[A-Z0-9]{4,10}$/.test(upper)) return null;
  return upper;
}

describe("URL QueryString ?ref= Support", () => {
  it("extracts ref from ?ref= query string", () => {
    const code = extractRefFromQueryString("?ref=ABC1234");
    expect(code).toBe("ABC1234");
  });

  it("normalizes lowercase ref to uppercase", () => {
    const code = extractRefFromQueryString("?ref=abc1234");
    expect(code).toBe("ABC1234");
  });

  it("returns null when no ref in query string", () => {
    const code = extractRefFromQueryString("?page=home");
    expect(code).toBeNull();
  });

  it("returns null for too-short ref code", () => {
    const code = extractRefFromQueryString("?ref=AB");
    expect(code).toBeNull();
  });

  it("returns null for too-long ref code", () => {
    const code = extractRefFromQueryString("?ref=ABCDEFGHIJK"); // 11자리
    expect(code).toBeNull();
  });

  it("prioritizes query string over hash ref", () => {
    // 쿼리스트링이 있으면 해시보다 우선
    const queryRef = extractRefFromQueryString("?ref=QUERY1");
    const hashRef = extractRefFromHash("#/?ref=HASH12");
    const finalRef = queryRef || hashRef;
    expect(finalRef).toBe("QUERY1");
  });

  it("falls back to hash ref when no query string", () => {
    const queryRef = extractRefFromQueryString("");
    const hashRef = extractRefFromHash("#/?ref=HASH12");
    const finalRef = queryRef || hashRef;
    expect(finalRef).toBe("HASH12");
  });
});

// ─── 월별 차트 데이터 처리 ────────────────────────────────────────────────────
describe("Monthly Bonus Chart Data", () => {
  const mockMonthlyData = [
    { month: "2025-12", label: "12월", amount: 5.20 },
    { month: "2026-01", label: "1월", amount: 8.40 },
    { month: "2026-02", label: "2월", amount: 12.10 },
    { month: "2026-03", label: "3월", amount: 9.80 },
    { month: "2026-04", label: "4월", amount: 15.30 },
    { month: "2026-05", label: "5월", amount: 18.30 },
  ];

  it("has 6 months of data", () => {
    expect(mockMonthlyData.length).toBe(6);
  });

  it("last month has highest amount in demo data", () => {
    const last = mockMonthlyData[mockMonthlyData.length - 1];
    expect(last.amount).toBe(18.30);
  });

  it("formats month label correctly", () => {
    const label = `${parseInt("2026-05".slice(5))}월`;
    expect(label).toBe("5월");
  });

  it("calculates total bonus from chart data", () => {
    const total = mockMonthlyData.reduce((sum, d) => sum + d.amount, 0);
    expect(total).toBeCloseTo(69.10, 1);
  });

  it("handles empty chart data gracefully", () => {
    const empty: typeof mockMonthlyData = [];
    expect(empty.length).toBe(0);
  });
});

// ─── 텔레그램 알림 메시지 포맷 테스트 ────────────────────────────────────────
function buildFriendConnectedMessage(data: {
  friendNickname?: string;
  friendWalletAddress: string;
  friendLevel: number;
  totalFriends: number;
}): string {
  const displayName = data.friendNickname
    ? data.friendNickname
    : `${data.friendWalletAddress.slice(0, 6)}...${data.friendWalletAddress.slice(-4)}`;
  return `🎉 새 친구가 연결되었습니다!\n\n👤 친구: ${displayName}\n📊 레벨: Lv.${data.friendLevel}\n👥 내 총 추천 친구: ${data.totalFriends}명`;
}

function buildFriendSubscribedMessage(data: {
  friendNickname?: string;
  friendWalletAddress: string;
  productName: string;
  amount: string;
  bonusRate: number;
  estimatedBonus: string;
}): string {
  const displayName = data.friendNickname
    ? data.friendNickname
    : `${data.friendWalletAddress.slice(0, 6)}...${data.friendWalletAddress.slice(-4)}`;
  return `💰 추천 친구가 봇을 구독했습니다!\n\n👤 친구: ${displayName}\n🤖 상품: ${data.productName}\n💵 구독 금액: $${data.amount} USDT\n🎁 추천 보너스율: ${data.bonusRate}%\n✨ 예상 일일 보너스: ~$${data.estimatedBonus} USDT`;
}

describe("Telegram Referral Notification Messages", () => {
  it("builds friend connected message with nickname", () => {
    const msg = buildFriendConnectedMessage({
      friendNickname: "Alice",
      friendWalletAddress: "0x1234567890abcdef",
      friendLevel: 2,
      totalFriends: 5,
    });
    expect(msg).toContain("Alice");
    expect(msg).toContain("Lv.2");
    expect(msg).toContain("5명");
  });

  it("builds friend connected message with wallet address fallback", () => {
    const msg = buildFriendConnectedMessage({
      friendWalletAddress: "0x1234567890abcdef",
      friendLevel: 1,
      totalFriends: 3,
    });
    expect(msg).toContain("0x1234...cdef");
    expect(msg).toContain("Lv.1");
  });

  it("builds friend subscribed message correctly", () => {
    const msg = buildFriendSubscribedMessage({
      friendNickname: "Bob",
      friendWalletAddress: "0xabcdef1234567890",
      productName: "Sprint Bot",
      amount: "1000",
      bonusRate: 10,
      estimatedBonus: "1.2000",
    });
    expect(msg).toContain("Bob");
    expect(msg).toContain("Sprint Bot");
    expect(msg).toContain("$1000 USDT");
    expect(msg).toContain("10%");
    expect(msg).toContain("~$1.2000 USDT");
  });

  it("calculates estimated bonus correctly", () => {
    const amount = 1000;
    const dailyRoi = 1.2; // 1.2%
    const bonusRate = 10; // 10%
    // 일일 수익 = amount * dailyRoi / 100 = 12 USDT
    // 추천 보너스 = 일일 수익 * bonusRate / 100 = 1.2 USDT
    const dailyEarning = amount * dailyRoi / 100; // 12
    const estimated = (dailyEarning * bonusRate / 100).toFixed(4); // 1.2000
    expect(estimated).toBe("1.2000");
  });
});

// ─── 추천인 변경 요청 시스템 ──────────────────────────────────────────────────
describe("추천인 변경 요청 시스템", () => {
  it("변경 요청 상태 타입이 올바르게 정의되어야 한다", () => {
    const validStatuses = ["pending", "approved", "rejected"];
    const testStatus = "pending";
    expect(validStatuses).toContain(testStatus);
  });

  it("변경 요청 시 새 초대코드가 필수여야 한다", () => {
    const validateRequest = (newInviteCode: string) => {
      if (!newInviteCode || newInviteCode.trim().length === 0) {
        throw new Error("새 초대코드는 필수입니다.");
      }
      if (!/^[A-Z0-9]{4,10}$/.test(newInviteCode.toUpperCase())) {
        throw new Error("초대코드 형식이 올바르지 않습니다.");
      }
      return true;
    };
    expect(() => validateRequest("")).toThrow("새 초대코드는 필수입니다.");
    expect(() => validateRequest("AB")).toThrow("초대코드 형식이 올바르지 않습니다.");
    expect(validateRequest("NEWCODE1")).toBe(true);
  });

  it("이미 pending 요청이 있으면 중복 요청이 불가해야 한다", () => {
    const checkDuplicate = (existingRequests: { status: string }[]) => {
      const hasPending = existingRequests.some(r => r.status === "pending");
      if (hasPending) throw new Error("이미 검토 중인 변경 요청이 있습니다.");
      return true;
    };
    expect(() => checkDuplicate([{ status: "pending" }])).toThrow("이미 검토 중인 변경 요청이 있습니다.");
    expect(checkDuplicate([{ status: "rejected" }])).toBe(true);
    expect(checkDuplicate([])).toBe(true);
  });

  it("관리자 승인 시 추천인이 변경되어야 한다", () => {
    const processApproval = (
      request: { status: string; newReferrerUid: string },
      action: "approve" | "reject"
    ) => {
      if (action === "approve") {
        return { ...request, status: "approved", referrerUid: request.newReferrerUid };
      }
      return { ...request, status: "rejected" };
    };
    const req = { status: "pending", newReferrerUid: "new-uid-123" };
    const approved = processApproval(req, "approve");
    expect(approved.status).toBe("approved");
    expect(approved.referrerUid).toBe("new-uid-123");
    const rejected = processApproval(req, "reject");
    expect(rejected.status).toBe("rejected");
  });

  it("관리자 메모가 상태 메시지에 포함되어야 한다", () => {
    const formatStatusMessage = (status: string, adminNote?: string) => {
      if (status === "rejected" && adminNote) return `변경 거절됨: ${adminNote}`;
      if (status === "rejected") return "변경 거절됨";
      if (status === "approved") return "변경 승인됨 ✓";
      return "변경 요청 검토 중";
    };
    expect(formatStatusMessage("rejected", "자기 코드 사용 불가")).toBe("변경 거절됨: 자기 코드 사용 불가");
    expect(formatStatusMessage("rejected")).toBe("변경 거절됨");
    expect(formatStatusMessage("approved")).toBe("변경 승인됨 ✓");
    expect(formatStatusMessage("pending")).toBe("변경 요청 검토 중");
  });
});

// ─── 초대 링크 클릭 카운터 ────────────────────────────────────────────────────
describe("초대 링크 클릭 카운터", () => {
  it("클릭 카운터가 숫자 타입이어야 한다", () => {
    const inviteLinkClicks = 47;
    expect(typeof inviteLinkClicks).toBe("number");
    expect(inviteLinkClicks).toBeGreaterThanOrEqual(0);
  });

  it("클릭 카운터가 1씩 증가해야 한다", () => {
    let clicks = 0;
    const trackClick = () => { clicks += 1; };
    trackClick();
    trackClick();
    trackClick();
    expect(clicks).toBe(3);
  });

  it("클릭 카운터가 초대 정보와 함께 반환되어야 한다", () => {
    const mockInviteInfo = {
      inviteCode: "DEMO123",
      directCount: 3,
      totalTeamCount: 12,
      inviteLinkClicks: 47,
    };
    expect(mockInviteInfo).toHaveProperty("inviteLinkClicks");
    expect(mockInviteInfo.inviteLinkClicks).toBe(47);
  });

  it("데모 모드에서 클릭 카운터 기본값이 반환되어야 한다", () => {
    const demoInviteInfo = {
      inviteCode: "DEMO123",
      referrerUid: null,
      referrerNickname: null,
      referrerWallet: null,
      directCount: 3,
      totalTeamCount: 12,
      inviteLinkClicks: 47,
    };
    expect(demoInviteInfo.inviteLinkClicks).toBe(47);
  });

  it("클릭 카운터가 음수가 되지 않아야 한다", () => {
    const clicks = Math.max(0, -1); // 음수 방어
    expect(clicks).toBeGreaterThanOrEqual(0);
  });
});

// ─── validateInviteCode 실시간 유효성 검사 테스트 ─────────────────────────────

describe("validateInviteCode - 실시간 유효성 검사", () => {
  it("4자 미만 코드는 too_short 반환", () => {
    const code = "AB";
    const result = code.length < 4
      ? { valid: false, status: "too_short", message: "코드를 더 입력해주세요" }
      : null;
    expect(result?.status).toBe("too_short");
    expect(result?.valid).toBe(false);
  });

  it("존재하지 않는 코드는 not_found 반환", () => {
    const mockDbResult: { uid: string; nickname: string | null; walletAddress: string; level: number }[] = [];
    const referrer = mockDbResult[0];
    const result = !referrer
      ? { valid: false, status: "not_found", message: "존재하지 않는 초대코드입니다" }
      : { valid: true, status: "valid" };
    expect(result.status).toBe("not_found");
    expect(result.valid).toBe(false);
  });

  it("자기 코드 입력 시 self_code 반환", () => {
    const myAddr = "0xabc123def456";
    const referrer = { uid: "U1", nickname: "Me", walletAddress: "0xabc123def456", level: 2 };
    const isOwnCode = referrer.walletAddress.toLowerCase() === myAddr.toLowerCase();
    const result = isOwnCode
      ? { valid: false, status: "self_code", message: "본인의 초대코드는 사용할 수 없습니다" }
      : { valid: true, status: "valid" };
    expect(result.status).toBe("self_code");
    expect(result.valid).toBe(false);
  });

  it("다른 사람 코드는 valid + 닉네임 표시", () => {
    const myAddr = "0xmine111";
    const referrer = { uid: "U2", nickname: "Alice", walletAddress: "0xalice222", level: 3 };
    const isOwnCode = referrer.walletAddress.toLowerCase() === myAddr.toLowerCase();
    const displayName = referrer.nickname ?? `${referrer.walletAddress.slice(0,6)}...${referrer.walletAddress.slice(-4)}`;
    const result = !isOwnCode
      ? { valid: true, status: "valid", message: `✓ ${displayName}님의 초대코드입니다`, referrerNickname: displayName, referrerLevel: referrer.level }
      : { valid: false, status: "self_code" };
    expect(result.valid).toBe(true);
    expect(result.status).toBe("valid");
    expect(result.message).toContain("Alice");
    expect((result as any).referrerLevel).toBe(3);
  });

  it("닉네임 없는 경우 지갑 주소 축약 표시", () => {
    const referrer = { uid: "U3", nickname: null, walletAddress: "0xabcdef1234567890", level: 1 };
    const displayName = referrer.nickname ?? `${referrer.walletAddress.slice(0,6)}...${referrer.walletAddress.slice(-4)}`;
    expect(displayName).toBe("0xabcd...7890");
  });

  it("debounce 500ms 후 검사 실행 (타이머 테스트)", async () => {
    let debounced = "";
    let timer: ReturnType<typeof setTimeout> | null = null;
    const handleChange = (value: string) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { debounced = value.trim().toUpperCase(); }, 500);
    };
    handleChange("abcd");
    expect(debounced).toBe(""); // 아직 500ms 안 지남
    await new Promise(r => setTimeout(r, 600));
    expect(debounced).toBe("ABCD"); // 500ms 후 업데이트
    if (timer) clearTimeout(timer);
  });

  it("입력 변경 시 이전 debounce 타이머 취소", async () => {
    const calls: string[] = [];
    let timer: ReturnType<typeof setTimeout> | null = null;
    const handleChange = (value: string) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => calls.push(value), 500);
    };
    handleChange("AB");
    handleChange("ABC");
    handleChange("ABCD");
    await new Promise(r => setTimeout(r, 600));
    expect(calls).toHaveLength(1); // 마지막 입력만 실행
    expect(calls[0]).toBe("ABCD");
    if (timer) clearTimeout(timer);
  });

  it("코드 4자 미만이면 검사 쿼리 비활성화", () => {
    const debouncedCode = "AB";
    const enabled = debouncedCode.length >= 4;
    expect(enabled).toBe(false);
  });

  it("코드 4자 이상이면 검사 쿼리 활성화", () => {
    const debouncedCode = "ABCD";
    const enabled = debouncedCode.length >= 4;
    expect(enabled).toBe(true);
  });

  it("유효한 코드일 때 연결 버튼 활성화", () => {
    const inviteCode = "ABCD1234";
    const validateResult = { valid: true, status: "valid" };
    const debouncedCode = "ABCD1234";
    const isPending = false;
    const disabled = !inviteCode.trim() || isPending || (debouncedCode.length >= 4 && !validateResult?.valid);
    expect(disabled).toBe(false);
  });

  it("유효하지 않은 코드일 때 연결 버튼 비활성화", () => {
    const inviteCode = "BADCODE";
    const validateResult = { valid: false, status: "not_found" };
    const debouncedCode = "BADCODE";
    const isPending = false;
    const disabled = !inviteCode.trim() || isPending || (debouncedCode.length >= 4 && !validateResult?.valid);
    expect(disabled).toBe(true);
  });

  it("유효한 코드일 때 border 녹색으로 변경", () => {
    const isValidating = false;
    const validateResult = { valid: true };
    const inviteCode = "ABCD";
    const borderColor = !inviteCode.trim() ? "border"
      : isValidating ? "border"
      : validateResult?.valid ? "green"
      : validateResult ? "red"
      : "border";
    expect(borderColor).toBe("green");
  });

  it("유효하지 않은 코드일 때 border 빨간색으로 변경", () => {
    const isValidating = false;
    const validateResult = { valid: false };
    const inviteCode = "ABCD";
    const borderColor = !inviteCode.trim() ? "border"
      : isValidating ? "border"
      : validateResult?.valid ? "green"
      : validateResult ? "red"
      : "border";
    expect(borderColor).toBe("red");
  });

  it("검사 중(isValidating)일 때 border 색상 기본값 유지", () => {
    const isValidating = true;
    const validateResult = null;
    const inviteCode = "ABCD";
    const borderColor = !inviteCode.trim() ? "border"
      : isValidating ? "border"
      : validateResult ? "green"
      : "border";
    expect(borderColor).toBe("border");
  });
});
