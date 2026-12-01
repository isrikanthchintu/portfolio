import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Srikanth Porandla, React.js Developer and Frontend Engineer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const [display, body] = await Promise.all([
    readFile(join(process.cwd(), "src/assets/og/bricolage-700.woff")),
    readFile(join(process.cwd(), "src/assets/og/plex-400.woff")),
  ]);

  const rows = [
    ["Invoice review", "React, TypeScript"],
    ["POS SaaS", "Redux, MUI"],
    ["AdTech marketplace", "Next.js, Maps"],
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#f4f6f8",
          color: "#172033",
          fontFamily: "Plex",
          padding: "72px 80px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontFamily: "Bricolage", fontSize: 88, lineHeight: 1, letterSpacing: -3 }}>
              Srikanth Porandla
            </div>
            <div style={{ fontFamily: "Bricolage", fontSize: 38, color: "#0f6e78", marginTop: 22 }}>
              React.js Developer and Frontend Engineer
            </div>
            <div style={{ fontSize: 28, color: "#4f5b6b", marginTop: 28, maxWidth: 640, lineHeight: 1.35 }}>
              3+ years building responsive web apps with React, Next.js and TypeScript.
            </div>
          </div>
          <div style={{ fontSize: 24, color: "#4f5b6b" }}>Hyderabad, India</div>
        </div>
        <div
          style={{
            width: 360,
            alignSelf: "center",
            display: "flex",
            flexDirection: "column",
            background: "#ffffff",
            border: "2px solid #dbe1e7",
            borderRadius: 14,
            fontSize: 22,
          }}
        >
          {rows.map(([a, b]) => (
            <div
              key={a}
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "18px 24px",
                borderBottom: "2px solid #dbe1e7",
              }}
            >
              <span>{a}</span>
              <span style={{ color: "#4f5b6b", fontSize: 19 }}>{b}</span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", padding: "18px 24px" }}>
            <span style={{ fontFamily: "Bricolage" }}>Total</span>
            <span style={{ fontFamily: "Bricolage", background: "#f6d76b", padding: "0 8px", borderRadius: 4 }}>
              3 products
            </span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Bricolage", data: display, weight: 700, style: "normal" },
        { name: "Plex", data: body, weight: 400, style: "normal" },
      ],
    },
  );
}
