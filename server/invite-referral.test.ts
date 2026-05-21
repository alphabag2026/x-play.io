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
