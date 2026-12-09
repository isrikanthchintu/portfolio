import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "./csv";
import { buildContactNotification, escapeHtml } from "./emailTemplate";

describe("csvCell", () => {
  it("quotes values containing separators, quotes or newlines", () => {
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("line1\nline2")).toBe('"line1\nline2"');
  });

  it("neutralises spreadsheet formula injection", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(csvCell("+1")).toBe("'+1");
    expect(csvCell("-1")).toBe("'-1");
    expect(csvCell("@SUM(A1)")).toBe("'@SUM(A1)");
  });

  it("renders null and undefined as empty", () => {
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
  });
});

describe("toCsv", () => {
  it("adds a BOM and CRLF line endings", () => {
    expect(toCsv(["A", "B"], [[1, "x"]])).toBe("\uFEFFA,B\r\n1,x\r\n");
  });
});

describe("buildContactNotification", () => {
  const input = {
    name: "<script>alert(1)</script>",
    email: "asha@example.com",
    phone: null,
    subject: "Role & <b>offer</b>",
    message: "Line one\n<img src=x onerror=alert(1)>",
  };
  const context = {
    requestId: "11111111-2222-4333-8444-555555555555",
    receivedAt: new Date("2026-12-08T10:00:00Z"),
    timeZone: "Asia/Kolkata",
    dashboardUrl: "https://example.com/admin/enquiries",
  };

  it("escapes every user-supplied value in the HTML body", () => {
    const { html } = buildContactNotification(input, context);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<b>offer</b>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("Line one<br>");
  });

  it("builds a plain text alternative and a subject without line breaks", () => {
    const { text, subject } = buildContactNotification(input, context);
    expect(text).toContain("Email: asha@example.com");
    expect(text).not.toContain("Phone:");
    expect(subject).not.toMatch(/[\r\n]/);
    expect(subject.length).toBeLessThanOrEqual(180);
  });

  it("escapes HTML special characters", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  });
});
