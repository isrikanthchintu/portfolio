import { describe, expect, it } from "vitest";
import { assessSubmission, contactContentHash } from "./spam";

describe("assessSubmission", () => {
  it("accepts a human submission", () => {
    expect(assessSubmission({ website: "", elapsedMs: 12_000 })).toBe("ok");
  });

  it("flags a filled honeypot as a bot", () => {
    expect(assessSubmission({ website: "https://spam.example", elapsedMs: 12_000 })).toBe("bot");
  });

  it("flags a non-string honeypot as a bot", () => {
    expect(assessSubmission({ website: ["x"], elapsedMs: 12_000 })).toBe("bot");
  });

  it("flags missing or invalid timing as a bot", () => {
    expect(assessSubmission({ website: "" })).toBe("bot");
    expect(assessSubmission({ website: "", elapsedMs: "5000" })).toBe("bot");
    expect(assessSubmission({ website: "", elapsedMs: -1 })).toBe("bot");
    expect(assessSubmission({ website: "", elapsedMs: Number.NaN })).toBe("bot");
    expect(assessSubmission(null)).toBe("bot");
  });

  it("flags submissions faster than the minimum fill time", () => {
    expect(assessSubmission({ website: "", elapsedMs: 1200 })).toBe("too-fast");
    expect(assessSubmission({ website: "", elapsedMs: 3000 })).toBe("ok");
  });
});

describe("contactContentHash", () => {
  const base = { name: "Asha Rao", email: "a@example.com", phone: null, subject: null, message: "Hello there" };

  it("ignores case and whitespace differences", () => {
    const a = contactContentHash({ ...base, email: "A@Example.com", message: "Hello  there\nfriend" });
    const b = contactContentHash({ ...base, email: "a@example.com", message: "hello there friend" });
    expect(a).toBe(b);
  });

  it("differs for different messages, subjects or senders", () => {
    const hash = contactContentHash(base);
    expect(contactContentHash({ ...base, message: "Hello again" })).not.toBe(hash);
    expect(contactContentHash({ ...base, email: "b@example.com" })).not.toBe(hash);
    expect(contactContentHash({ ...base, subject: "Freelance project" })).not.toBe(hash);
  });

  it("treats repeated submissions without a message as duplicates", () => {
    const noMessage = { ...base, message: null };
    expect(contactContentHash(noMessage)).toBe(contactContentHash({ ...noMessage }));
  });
});
