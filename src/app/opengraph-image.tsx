import { ImageResponse } from "next/og";

export const alt = "NORDVANTA — Norwegian Origin. Global Appeal.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Share image for links pasted into email, chat and social media. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(140deg, #16354A 0%, #101E2A 60%, #0B1720 100%)",
          color: "#F7FAFA",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 56, height: 2, background: "#C6AE83" }} />
          <div
            style={{
              fontSize: 22,
              letterSpacing: 8,
              color: "#C7DDE5",
              textTransform: "uppercase",
            }}
          >
            Norwegian Origin
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 104, letterSpacing: 14, fontWeight: 600 }}>NORDVANTA</div>
          <div
            style={{
              marginTop: 26,
              fontSize: 40,
              color: "#C7DDE5",
              letterSpacing: 1,
            }}
          >
            Norwegian Origin. Global Appeal.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 21,
            letterSpacing: 3,
            color: "#9FB6C2",
            textTransform: "uppercase",
          }}
        >
          <div>Water · Food · Design · Wool</div>
          <div style={{ color: "#C6AE83" }}>Concept in development</div>
        </div>
      </div>
    ),
    size,
  );
}
