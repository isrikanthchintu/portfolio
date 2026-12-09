import { describe, expect, it } from "vitest";
import { detectDeviceType, isBotUserAgent, normalizePagePath, normalizeReferrer, parsePageView } from "./analyticsRequest";

const UA = {
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  androidPhone: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
  androidTablet: "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  ipad: "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  desktop: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  googlebot: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  headless: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0 Safari/537.36",
};

describe("detectDeviceType", () => {
  it("classifies phones, tablets and desktops", () => {
    expect(detectDeviceType(UA.iphone)).toBe("mobile");
    expect(detectDeviceType(UA.androidPhone)).toBe("mobile");
    expect(detectDeviceType(UA.ipad)).toBe("tablet");
    expect(detectDeviceType(UA.androidTablet)).toBe("tablet");
    expect(detectDeviceType(UA.desktop)).toBe("desktop");
    expect(detectDeviceType(null)).toBe("desktop");
  });
});

describe("isBotUserAgent", () => {
  it("detects crawlers, headless browsers and missing agents", () => {
    expect(isBotUserAgent(UA.googlebot)).toBe(true);
    expect(isBotUserAgent(UA.headless)).toBe(true);
    expect(isBotUserAgent("curl/8.4.0")).toBe(true);
    expect(isBotUserAgent("")).toBe(true);
    expect(isBotUserAgent(null)).toBe(true);
  });

  it("allows real browsers", () => {
    expect(isBotUserAgent(UA.desktop)).toBe(false);
    expect(isBotUserAgent(UA.iphone)).toBe(false);
  });
});

describe("normalizePagePath", () => {
  it("keeps only the pathname", () => {
    expect(normalizePagePath("/")).toBe("/");
    expect(normalizePagePath("/projects/?utm_source=x#top")).toBe("/projects");
  });

  it("rejects admin, api and non-path values", () => {
    expect(normalizePagePath("/admin")).toBeNull();
    expect(normalizePagePath("/admin/enquiries")).toBeNull();
    expect(normalizePagePath("/api/contact")).toBeNull();
    expect(normalizePagePath("https://evil.example/")).toBeNull();
    expect(normalizePagePath("//evil.example/")).toBeNull();
    expect(normalizePagePath(42)).toBeNull();
    expect(normalizePagePath(`/${"a".repeat(600)}`)).toBeNull();
  });

  it("does not treat lookalike prefixes as admin", () => {
    expect(normalizePagePath("/administrator-notes")).toBe("/administrator-notes");
  });
});

describe("normalizeReferrer", () => {
  it("stores only the external hostname", () => {
    expect(normalizeReferrer("https://www.Google.com/search?q=secret", "portfolio.vercel.app")).toBe("google.com");
    expect(normalizeReferrer("https://linkedin.com/in/someone", null)).toBe("linkedin.com");
  });

  it("drops self-referrals, invalid and non-http referrers", () => {
    expect(normalizeReferrer("https://portfolio.vercel.app/", "portfolio.vercel.app")).toBeNull();
    expect(normalizeReferrer("http://localhost:3000/", "localhost:3000")).toBeNull();
    expect(normalizeReferrer("not a url", null)).toBeNull();
    expect(normalizeReferrer("javascript:alert(1)", null)).toBeNull();
    expect(normalizeReferrer("", null)).toBeNull();
  });
});

describe("parsePageView", () => {
  const visitorId = "3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a4b";

  it("accepts a valid payload", () => {
    expect(parsePageView({ visitorId, path: "/", referrer: "https://github.com/x" }, "site.dev")).toEqual({
      visitorId,
      path: "/",
      referrer: "github.com",
    });
  });

  it("rejects invalid visitor ids and paths", () => {
    expect(parsePageView({ visitorId: "not-a-uuid", path: "/" }, null)).toBeNull();
    expect(parsePageView({ visitorId, path: "/admin" }, null)).toBeNull();
    expect(parsePageView(null, null)).toBeNull();
  });
});
