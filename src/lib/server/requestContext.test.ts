import { describe, expect, it } from "vitest";
import { formatLocation, parseUserAgent, readGeoHeaders } from "./requestContext";

describe("readGeoHeaders", () => {
  it("reads and decodes Vercel geo headers", () => {
    const headers = new Headers({
      "x-vercel-ip-country": "in",
      "x-vercel-ip-country-region": "TG",
      "x-vercel-ip-city": "S%C3%A3o%20Paulo",
      "x-vercel-ip-as-number": "24560",
    });
    expect(readGeoHeaders(headers)).toEqual({ country: "IN", region: "TG", city: "São Paulo", asn: "AS24560" });
  });

  it("returns nulls when headers are missing or malformed", () => {
    expect(readGeoHeaders(new Headers())).toEqual({ country: null, region: null, city: null, asn: null });
    const bad = new Headers({ "x-vercel-ip-country": "INDIA", "x-vercel-ip-asn": "not-a-number", "x-vercel-ip-city": "%E0%A4" });
    const geo = readGeoHeaders(bad);
    expect(geo.country).toBeNull();
    expect(geo.asn).toBeNull();
    expect(geo.city).toBe("%E0%A4");
  });
});

describe("parseUserAgent", () => {
  it("summarizes common browsers", () => {
    expect(
      parseUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0"),
    ).toEqual({ deviceType: "desktop", os: "Windows", browser: "Edge 131" });
    expect(
      parseUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1"),
    ).toEqual({ deviceType: "mobile", os: "iOS", browser: "Safari 18" });
    expect(
      parseUserAgent("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36"),
    ).toEqual({ deviceType: "mobile", os: "Android", browser: "Chrome 131" });
  });

  it("keeps the browser label within the database limit for absurd versions", () => {
    const { browser } = parseUserAgent(`Mozilla/5.0 (X11; Linux x86_64) Chrome/${"9".repeat(60)} Safari/537.36`);
    expect(browser).toBe("Chrome 9999");
  });

  it("handles an empty user agent", () => {
    expect(parseUserAgent(null)).toEqual({ deviceType: "desktop", os: null, browser: null });
  });
});

describe("formatLocation", () => {
  it("joins the known parts", () => {
    expect(formatLocation({ city: "Hyderabad", region: "TG", country: "IN" })).toBe("Hyderabad, TG, IN");
    expect(formatLocation({ city: null, region: null, country: "US" })).toBe("US");
    expect(formatLocation({ city: null, region: null, country: null })).toBeNull();
  });
});
