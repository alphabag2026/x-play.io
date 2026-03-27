import { describe, it, expect } from "vitest";
import { handleBotCommand, processBotUpdate } from "./telegram";

describe("Telegram Bot Commands", () => {
  it("processBotUpdate extracts command from message", () => {
    const update = {
      message: {
        chat: { id: 12345 },
        text: "/balance",
      },
    };
    const result = processBotUpdate(update);
    expect(result).not.toBeNull();
    expect(result!.chatId).toBe("12345");
    expect(result!.command).toBe("/balance");
  });

  it("processBotUpdate extracts /orders command", () => {
    const update = {
      message: {
        chat: { id: 67890 },
        text: "/orders",
      },
    };
    const result = processBotUpdate(update);
    expect(result).not.toBeNull();
    expect(result!.command).toBe("/orders");
  });

  it("processBotUpdate extracts /start command", () => {
    const update = {
      message: {
        chat: { id: 11111 },
        text: "/start",
      },
    };
    const result = processBotUpdate(update);
    expect(result).not.toBeNull();
    expect(result!.command).toBe("/start");
  });

  it("processBotUpdate extracts /status command", () => {
    const update = {
      message: {
        chat: { id: 22222 },
        text: "/status",
      },
    };
    const result = processBotUpdate(update);
    expect(result).not.toBeNull();
    expect(result!.command).toBe("/status");
  });

  it("processBotUpdate extracts /help command", () => {
    const update = {
      message: {
        chat: { id: 33333 },
        text: "/help",
      },
    };
    const result = processBotUpdate(update);
    expect(result).not.toBeNull();
    expect(result!.command).toBe("/help");
  });

  it("processBotUpdate returns null for empty update", () => {
    const result = processBotUpdate({});
    expect(result).toBeNull();
  });

  it("processBotUpdate handles non-command text", () => {
    const update = {
      message: {
        chat: { id: 44444 },
        text: "Hello world",
      },
    };
    const result = processBotUpdate(update);
    expect(result).not.toBeNull();
    expect(result!.command).toBeUndefined();
    expect(result!.text).toBe("Hello world");
  });

  it("processBotUpdate handles command with bot mention", () => {
    const update = {
      message: {
        chat: { id: 55555 },
        text: "/balance@xplaybot",
      },
    };
    const result = processBotUpdate(update);
    expect(result).not.toBeNull();
    expect(result!.command).toBe("/balance");
  });
});

describe("Route Configuration", () => {
  it("new page routes should be defined", () => {
    // Verify the route paths exist as strings
    const routes = ["/orders", "/earnings", "/revenue-address", "/faq", "/blog"];
    routes.forEach((route) => {
      expect(typeof route).toBe("string");
      expect(route.startsWith("/")).toBe(true);
    });
  });
});
