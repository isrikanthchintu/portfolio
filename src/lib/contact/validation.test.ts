import { describe, expect, it } from "vitest";
import { isValidEmail, isValidPhone, sanitizeMultiline, sanitizeSingleLine, validateContact } from "./validation";

const valid = {
  name: "Asha Rao",
  email: "asha@example.com",
  phone: "+91 98765 43210",
  subject: "Frontend role",
  message: "Hello, I would like to talk about a frontend role at our company.",
};

describe("sanitizeSingleLine", () => {
  it("trims, collapses whitespace and removes line breaks", () => {
    expect(sanitizeSingleLine("  Asha \n\t Rao  ")).toBe("Asha Rao");
  });

  it("strips control and bidi override characters", () => {
    expect(sanitizeSingleLine("Ash\u0000a\u202E Rao\u200B")).toBe("Asha Rao");
  });

  it("returns an empty string for non-string input", () => {
    expect(sanitizeSingleLine(42)).toBe("");
    expect(sanitizeSingleLine(null)).toBe("");
    expect(sanitizeSingleLine({ toString: () => "x" })).toBe("");
  });
});

describe("sanitizeMultiline", () => {
  it("normalises line endings and limits blank lines", () => {
    expect(sanitizeMultiline("Hi\r\n\r\n\r\n\r\nThere  \r\n")).toBe("Hi\n\nThere");
  });

  it("keeps intentional line breaks but removes control characters", () => {
    expect(sanitizeMultiline("Line 1\nLine\u0007 2")).toBe("Line 1\nLine 2");
  });
});

describe("isValidEmail", () => {
  it.each(["a@b.co", "first.last+tag@sub.example.org", "x_y@domain.io"])("accepts %s", (email) => {
    expect(isValidEmail(email)).toBe(true);
  });

  it.each(["plain", "a@b", "a@@b.com", ".a@b.com", "a..b@c.com", "a@b.c", "a b@c.com", `${"a".repeat(65)}@b.com`])(
    "rejects %s",
    (email) => {
      expect(isValidEmail(email)).toBe(false);
    },
  );
});

describe("isValidPhone", () => {
  it.each(["+91 98765 43210", "(040) 2345-6789", "9876543210", "+1-555-010-9999"])("accepts %s", (phone) => {
    expect(isValidPhone(phone)).toBe(true);
  });

  it.each(["12345", "+91 98765 43210 12345", "98765+43210", "call me", "++919876543210"])("rejects %s", (phone) => {
    expect(isValidPhone(phone)).toBe(false);
  });
});

describe("validateContact", () => {
  it("returns sanitised data for a valid submission", () => {
    const result = validateContact({ ...valid, name: "  Asha   Rao ", subject: "" });
    expect(result).toEqual({
      ok: true,
      data: { ...valid, name: "Asha Rao", subject: null },
    });
  });

  it("treats a blank phone and subject as null", () => {
    const result = validateContact({ ...valid, phone: "   ", subject: "  " });
    expect(result.ok && result.data.phone).toBeNull();
    expect(result.ok && result.data.subject).toBeNull();
  });

  it("requires only name and email", () => {
    const result = validateContact({});
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["email", "name"]);
  });

  it("accepts a submission without a message", () => {
    const result = validateContact({ ...valid, message: "   \n  " });
    expect(result.ok && result.data.message).toBeNull();
  });

  it("still validates a message when one is provided", () => {
    const result = validateContact({ ...valid, message: "Hi" });
    expect(!result.ok && result.errors.message).toMatch(/at least 10/);
  });

  it("rejects links in the subject", () => {
    const result = validateContact({ ...valid, subject: "Visit https://spam.example" });
    expect(!result.ok && result.errors.subject).toBeTruthy();
  });

  it("rejects non-object payloads", () => {
    expect(validateContact(null).ok).toBe(false);
    expect(validateContact("hello").ok).toBe(false);
  });

  it("enforces message length limits", () => {
    expect(validateContact({ ...valid, message: "short" }).ok).toBe(false);
    expect(validateContact({ ...valid, message: "a".repeat(5001) }).ok).toBe(false);
    expect(validateContact({ ...valid, message: "a".repeat(5000) }).ok).toBe(true);
  });

  it("rejects messages with too many links", () => {
    const message = "See https://a.com https://b.com https://c.com https://d.com please";
    const result = validateContact({ ...valid, message });
    expect(!result.ok && result.errors.message).toMatch(/links/);
  });

  it("rejects names that contain links or no letters", () => {
    expect(validateContact({ ...valid, name: "https://spam.example" }).ok).toBe(false);
    expect(validateContact({ ...valid, name: "12345" }).ok).toBe(false);
  });

  it("accepts names in non-Latin scripts", () => {
    expect(validateContact({ ...valid, name: "శ్రీకాంత్" }).ok).toBe(true);
  });

  it("rejects an invalid optional phone", () => {
    const result = validateContact({ ...valid, phone: "abc" });
    expect(!result.ok && result.errors.phone).toBeTruthy();
  });

  it("prevents header injection through the subject", () => {
    const result = validateContact({ ...valid, subject: "Hi\r\nBcc: victim@example.com" });
    expect(result.ok && result.data.subject).toBe("Hi Bcc: victim@example.com");
  });
});
