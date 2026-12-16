import type { CSSProperties } from "react";

const HEART_COUNT = 24;
type HeartStyle = CSSProperties & {
  "--heart-x": string;
  "--heart-size": string;
  "--heart-duration": string;
  "--heart-delay": string;
  "--heart-drift": string;
  "--heart-rotate": string;
  "--heart-opacity": string;
};

export function FallingHearts() {
  return (
    <div className="falling-hearts" aria-hidden="true">
      {Array.from({ length: HEART_COUNT }, (_, index) => {
        const style: HeartStyle = {
          "--heart-x": `${(index * 37 + 5) % 100}%`,
          "--heart-size": `${11 + ((index * 17) % 22)}px`,
          "--heart-duration": `${11 + ((index * 7) % 10)}s`,
          "--heart-delay": `${-((index * 13) % 19)}s`,
          "--heart-drift": `${index % 2 === 0 ? 1 : -1}${12 + ((index * 11) % 35)}px`,
          "--heart-rotate": `${index % 2 === 0 ? 1 : -1}${12 + ((index * 19) % 42)}deg`,
          "--heart-opacity": `${0.2 + ((index * 7) % 5) * 0.07}`,
        };

        return <span className="falling-heart" style={style} key={index}>♥</span>;
      })}
    </div>
  );
}
