import { describe, it, expect } from "vitest";

describe("WalletConnect Project ID", () => {
  it("VITE_WALLETCONNECT_PROJECT_ID should be set and valid format", () => {
    // In server test context, check that the env var is a valid 32-char hex string
    const projectId = process.env.VITE_WALLETCONNECT_PROJECT_ID;
    // The env var should be set (not undefined/empty)
    expect(projectId).toBeDefined();
    expect(projectId).not.toBe("");
    // WalletConnect Project IDs are 32-char hex strings
    if (projectId) {
      expect(projectId.length).toBe(32);
      expect(/^[0-9a-f]+$/i.test(projectId)).toBe(true);
    }
  });
});
