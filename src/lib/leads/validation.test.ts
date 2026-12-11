import { describe, expect, it } from "vitest";
import { parseLeadContact, parseLinkedInProfile, validateLead } from "./validation";

describe("parseLinkedInProfile", () => {
  it("normalizes common LinkedIn profile URL shapes", () => {
    expect(parseLinkedInProfile("linkedin.com/in/asha-rao")).toBe("https://www.linkedin.com/in/asha-rao");
    expect(parseLinkedInProfile("https://in.linkedin.com/in/asha-rao/?trk=x")).toBe("https://www.linkedin.com/in/asha-rao");
    expect(parseLinkedInProfile("HTTPS://WWW.LINKEDIN.COM/in/asha-rao")).toBe("https://www.linkedin.com/in/asha-rao");
  });

  it("rejects non-profile and look-alike URLs", () => {
    expect(parseLinkedInProfile("https://linkedin.com/company/acme")).toBeNull();
    expect(parseLinkedInProfile("https://linkedin.com.evil.io/in/asha")).toBeNull();
    expect(parseLinkedInProfile("https://user:pw@linkedin.com/in/asha")).toBeNull();
    expect(parseLinkedInProfile("javascript:alert(1)")).toBeNull();
    expect(parseLinkedInProfile("https://linkedin.com/in/")).toBeNull();
  });
});

describe("parseLeadContact", () => {
  it("detects and lowercases emails", () => {
    expect(parseLeadContact("  Asha@Example.COM ")).toEqual({ type: "email", value: "asha@example.com" });
  });

  it("returns null for invalid input", () => {
    expect(parseLeadContact("asha@")).toBeNull();
    expect(parseLeadContact("hello")).toBeNull();
    expect(parseLeadContact(42)).toBeNull();
    expect(parseLeadContact("")).toBeNull();
  });
});

describe("validateLead", () => {
  const base = { contact: "asha@example.com", intent: "intro_call", source: "contact_quick_action" };

  it("accepts a minimal lead and normalizes an empty note to null", () => {
    const result = validateLead({ ...base, note: "   " });
    expect(result).toEqual({
      ok: true,
      data: { contact: { type: "email", value: "asha@example.com" }, note: null, intent: "intro_call", source: "contact_quick_action" },
    });
  });

  it("requires a contact", () => {
    const result = validateLead({ ...base, contact: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.contact).toMatch(/Enter your email/);
  });

  it("rejects long notes and link-heavy notes", () => {
    const long = validateLead({ ...base, note: "a".repeat(501) });
    const linky = validateLead({ ...base, note: "https://a.io https://b.io https://c.io" });
    expect(long).toEqual({ ok: false, errors: { note: "Keep the note under 500 characters." } });
    expect(linky).toEqual({ ok: false, errors: { note: "Please include no more than 2 links." } });
  });

  it("strips lone surrogates from the note", () => {
    const result = validateLead({ ...base, note: "Hello \ud83d there 😀" });
    expect(result.ok && result.data.note).toBe("Hello  there 😀");
  });

  it("rejects unknown intents or sources", () => {
    expect(validateLead({ ...base, intent: "hack" }).ok).toBe(false);
    expect(validateLead({ ...base, source: "elsewhere" }).ok).toBe(false);
  });
});
