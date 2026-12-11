import { describe, expect, it } from "vitest";
import { EMPTY_ATTRIBUTION } from "@/lib/tracking/events";
import {
  buildDiscordPayload,
  buildLeadEmail,
  buildLeadFields,
  buildSlackPayload,
  type LeadMessageInput,
  summarizeTimeline,
} from "./leadMessage";

const lead: LeadMessageInput = {
  id: "lead-1",
  contact: { type: "linkedin", value: "https://www.linkedin.com/in/asha-rao" },
  note: "@everyone <b>hi</b> *bold*",
  intent: "architecture_notes",
  source: "contact_quick_action",
  pagePath: "/",
  viewedProjects: ["kuvera-pos"],
  attribution: { ...EMPTY_ATTRIBUTION, ref: "linkedin-post", utmSource: "linkedin" },
  context: { country: "IN", region: "TG", city: "Hyderabad", asn: "AS24560", deviceType: "desktop", os: "macOS", browser: "Chrome 131" },
  timeline: [
    { name: "session_start", metadata: {} },
    { name: "case_study_expand", metadata: { projectName: "Kuvera" } },
    { name: "case_study_expand", metadata: { projectName: "Adzdrive" } },
    { name: "scroll_depth", metadata: { depth: 75 } },
    { name: "resume_download", metadata: { location: "hero" } },
  ],
  receivedAt: new Date("2026-12-10T10:00:00Z"),
};

describe("summarizeTimeline", () => {
  it("counts meaningful interactions and the deepest scroll", () => {
    expect(summarizeTimeline(lead.timeline)).toEqual({
      interactions: ["case_study_expand ×2", "resume_download"],
      projectsTouched: ["Kuvera", "Adzdrive"],
      maxScroll: 75,
    });
  });
});

describe("buildLeadFields", () => {
  it("includes contact, location, network, attribution and projects", () => {
    const fields = Object.fromEntries(buildLeadFields(lead).map((f) => [f.label, f.value]));
    expect(fields.Location).toBe("Hyderabad, TG, IN");
    expect(fields.Network).toBe("AS24560");
    expect(fields.Attribution).toBe("ref=linkedin-post · utm_source=linkedin");
    expect(fields["Viewed projects"]).toBe("Kuvera");
    expect(fields.Activity).toBe("case_study_expand ×2, resume_download, scrolled 75%");
  });
});

describe("webhook payloads", () => {
  it("disables Discord mentions and escapes markdown in free text", () => {
    const payload = buildDiscordPayload(lead);
    expect(payload.allowed_mentions).toEqual({ parse: [] });
    const note = payload.embeds[0].fields.find((f) => f.name === "Note")?.value ?? "";
    expect(note).toContain("\\*bold\\*");
  });

  it("keeps Discord contact links and emails intact", () => {
    const withUnderscore = { ...lead, contact: { type: "linkedin" as const, value: "https://www.linkedin.com/in/asha_rao-01" } };
    const linkedIn = buildDiscordPayload(withUnderscore).embeds[0].fields.find((f) => f.name === "Contact")?.value;
    expect(linkedIn).toBe("https://www.linkedin.com/in/asha_rao-01 (LinkedIn)");

    const withEmail = { ...lead, contact: { type: "email" as const, value: "asha_r@example.com" } };
    const email = buildDiscordPayload(withEmail).embeds[0].fields.find((f) => f.name === "Contact")?.value;
    expect(email).toBe("asha_r@example.com (email)");
  });

  it("escapes Slack control characters", () => {
    const text = buildSlackPayload(lead).blocks[1].text?.text ?? "";
    expect(text).toContain("&lt;b&gt;hi&lt;/b&gt;");
    expect(text).not.toContain("<b>");
  });

  it("escapes HTML in the email", () => {
    const email = buildLeadEmail(lead);
    expect(email.html).toContain("&lt;b&gt;hi&lt;/b&gt;");
    expect(email.html).not.toContain("<b>hi</b>");
    expect(email.subject).toContain("Request architecture notes");
  });
});
