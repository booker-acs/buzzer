"use client";

// Draws a ring of small "marquee bulbs" around a square container.
// Percentage-based positioning means it scales correctly at any size,
// unlike a fixed pixel radius.
export default function BulbRing({ lit = false, won = false, count = 20 }) {
  const bulbs = Array.from({ length: count });
  const radiusPct = 47;

  return (
    <>
      {bulbs.map((_, i) => {
        const angle = (i / count) * 2 * Math.PI;
        const left = 50 + radiusPct * Math.cos(angle);
        const top = 50 + radiusPct * Math.sin(angle);
        const delay = (i % 10) * 0.1;

        return (
          <span
            key={i}
            className={`bulb ${won ? "won" : lit ? "lit" : ""}`}
            style={{
              left: `${left}%`,
              top: `${top}%`,
              transform: "translate(-50%, -50%)",
              animationDelay: `${delay}s`,
            }}
          />
        );
      })}
    </>
  );
}
