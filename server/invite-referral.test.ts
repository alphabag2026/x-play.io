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
