import { describe, expect, it } from "vitest";
import { parseLeadSessionContext, parseMetadata, parseTrackEvent } from "./trackingRequest";

const SESSION = "3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a4b";

const valid = {
  name: "resume_download",
  sessionId: SESSION,
  visitorId: "8E0B6F7A-1C2D-4E3F-9A8B-7C6D5E4F3A2B",
  path: "/?utm_source=x#contact",
  referrer: "https://www.linkedin.com/feed/",
  attribution: {
    utmSource: "linkedin",
    utmMedium: "social",
    utmCampaign: "launch",
    ref: "post",
    landingReferrer: "https://www.google.com/search?q=x",
    landingPath: "/",
  },
  screen: "1920x1080",
  language: "en-IN",
  metadata: { location: "hero" },
};

describe("parseTrackEvent", () => {
  it("parses and normalizes a valid event", () => {
    const event = parseTrackEvent(valid, "portfolio.example");
    expect(event).toMatchObject({
      name: "resume_download",
      sessionId: SESSION,
      visitorId: "8e0b6f7a-1c2d-4e3f-9a8b-7c6d5e4f3a2b",
      path: "/",
      referrer: "linkedin.com",
      screen: "1920x1080",
      language: "en-IN",
      metadata: { location: "hero" },
    });
    expect(event?.attribution.landingReferrer).toBe("google.com");
  });

  it("rejects unknown event names, bad session ids and excluded paths", () => {
    expect(parseTrackEvent({ ...valid, name: "drop_table" }, null)).toBeNull();
    expect(parseTrackEvent({ ...valid, sessionId: "abc" }, null)).toBeNull();
    expect(parseTrackEvent({ ...valid, path: "/admin" }, null)).toBeNull();
    expect(parseTrackEvent(null, null)).toBeNull();
  });

  it("drops malformed environment fields instead of failing", () => {
    const event = parseTrackEvent({ ...valid, screen: "huge", language: "<script>" }, null);
    expect(event?.screen).toBeNull();
    expect(event?.language).toBeNull();
  });

  it("never leaves a broken emoji when truncating or receiving lone surrogates", () => {
    const event = parseTrackEvent(
      { ...valid, attribution: { utmCampaign: `${"a".repeat(99)}😀😀`, ref: "x\ud83d" }, metadata: { note: "\udc00ok" } },
      null,
    );
    expect(event?.attribution.utmCampaign).toBe(`${"a".repeat(99)}😀`);
    expect(event?.attribution.ref).toBe("x");
    expect(event?.metadata.note).toBe("ok");
  });

  it("truncates long attribution values", () => {
    const event = parseTrackEvent({ ...valid, attribution: { utmSource: "x".repeat(300) } }, null);
    expect(event?.attribution.utmSource).toHaveLength(100);
    expect(event?.attribution.ref).toBeNull();
  });
});

describe("parseMetadata", () => {
  it("allows flat primitive values only", () => {
    expect(parseMetadata({ depth: 50, ok: true, name: "Kuvera" })).toEqual({ depth: 50, ok: true, name: "Kuvera" });
    expect(parseMetadata(undefined)).toEqual({});
    expect(parseMetadata({ nested: { a: 1 } })).toBeNull();
    expect(parseMetadata({ "bad key": 1 })).toBeNull();
    expect(parseMetadata({ n: Number.NaN })).toBeNull();
    expect(parseMetadata([1, 2])).toBeNull();
  });

  it("limits key count and value length", () => {
    const many = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`k${i}`, i]));
    expect(parseMetadata(many)).toBeNull();
    expect(parseMetadata({ text: "y".repeat(500) })?.text).toHaveLength(200);
  });
});

describe("parseLeadSessionContext", () => {
  it("keeps only known project slugs, de-duplicated", () => {
    const context = parseLeadSessionContext(
      { sessionId: SESSION, viewedProjects: ["kuvera-pos", "kuvera-pos", "unknown", 5, "adzdrive"] },
      null,
    );
    expect(context.viewedProjects).toEqual(["kuvera-pos", "adzdrive"]);
    expect(context.sessionId).toBe(SESSION);
  });

  it("tolerates a missing body", () => {
    const context = parseLeadSessionContext(undefined, null);
    expect(context).toMatchObject({ sessionId: null, visitorId: null, viewedProjects: [], path: null });
  });
});
