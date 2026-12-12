"use client";

import { useEffect, useState } from "react";

const hearts = [
  { left: "4%", top: "-5%", delay: "0ms", size: "18px", rotate: "-14deg", duration: "1.25s" },
  { left: "10%", top: "-12%", delay: "180ms", size: "26px", rotate: "12deg", duration: "1.45s" },
  { left: "16%", top: "-4%", delay: "70ms", size: "20px", rotate: "-8deg", duration: "1.15s" },
  { left: "22%", top: "-16%", delay: "320ms", size: "32px", rotate: "10deg", duration: "1.55s" },
  { left: "29%", top: "-7%", delay: "100ms", size: "17px", rotate: "-18deg", duration: "1.3s" },
  { left: "35%", top: "-13%", delay: "260ms", size: "23px", rotate: "8deg", duration: "1.5s" },
  { left: "42%", top: "-4%", delay: "40ms", size: "29px", rotate: "-11deg", duration: "1.2s" },
  { left: "49%", top: "-15%", delay: "390ms", size: "19px", rotate: "15deg", duration: "1.6s" },
  { left: "56%", top: "-6%", delay: "140ms", size: "25px", rotate: "-5deg", duration: "1.35s" },
  { left: "63%", top: "-12%", delay: "300ms", size: "18px", rotate: "13deg", duration: "1.48s" },
  { left: "70%", top: "-3%", delay: "80ms", size: "31px", rotate: "-12deg", duration: "1.18s" },
  { left: "77%", top: "-14%", delay: "230ms", size: "21px", rotate: "7deg", duration: "1.52s" },
  { left: "84%", top: "-6%", delay: "30ms", size: "27px", rotate: "-16deg", duration: "1.28s" },
  { left: "91%", top: "-11%", delay: "350ms", size: "19px", rotate: "10deg", duration: "1.58s" },
  { left: "97%", top: "-2%", delay: "120ms", size: "24px", rotate: "-7deg", duration: "1.32s" },
];
const logoLines = ["LOCKET", "GOLD"];

export function ReloadSplash() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const navigation = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;

    if (navigation?.type !== "reload") return;

    setVisible(true);
    const timeout = window.setTimeout(() => setVisible(false), 2200);
    return () => window.clearTimeout(timeout);
  }, []);

  if (!visible) return null;

  return (
    <div className="reload-splash" aria-hidden="true">
      <div className="reload-splash-hearts">
        {hearts.map((heart, index) => (
          <span
            className="reload-splash-heart"
            key={index}
            style={{
              left: heart.left,
              top: heart.top,
              animationDelay: heart.delay,
              animationDuration: heart.duration,
              fontSize: heart.size,
              rotate: heart.rotate,
            }}
          >
            ♥
          </span>
        ))}
      </div>
      <div className="reload-splash-logo">
        {logoLines.map((line, lineIndex) => (
          <span className="reload-splash-line" key={line}>
            {Array.from(line).map((letter, letterIndex) => (
              <span
                className="reload-splash-letter"
                key={`${line}-${letterIndex}`}
                style={{ animationDelay: `${100 + (lineIndex * 6 + letterIndex) * 55}ms` }}
              >
                {letter}
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}
