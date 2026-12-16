import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { C } from "../theme";

const STARS = new Array(70).fill(0).map((_, i) => ({
  x: random(`x${i}`) * 100,
  y: random(`y${i}`) * 100,
  r: 1 + random(`r${i}`) * 2.6,
  speed: 0.15 + random(`s${i}`) * 0.5,
  phase: random(`p${i}`) * Math.PI * 2,
}));

/** Céu noturno do Aster em movimento: gradiente que respira, estrelas que piscam e sobem devagar, grão e vinheta. */
export const Backdrop: React.FC<{ hue?: number }> = ({ hue = 0 }) => {
  const frame = useCurrentFrame();
  const drift = frame / 30;
  return (
    <AbsoluteFill style={{ background: C.night, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          filter: `hue-rotate(${hue}deg)`,
          background: `radial-gradient(1200px 800px at ${30 + Math.sin(drift / 4) * 12}% ${25 + Math.cos(drift / 5) * 10}%, #1d5bff 0%, transparent 60%),
            radial-gradient(900px 700px at ${78 + Math.cos(drift / 3.5) * 10}% ${70 + Math.sin(drift / 4.5) * 8}%, #0a8f8a55 0%, transparent 65%),
            radial-gradient(1400px 900px at 50% 120%, #2a1bff66 0%, transparent 60%),
            linear-gradient(160deg, #0a1f6b 0%, #06123a 60%, #040b26 100%)`,
        }}
      />
      {STARS.map((star, i) => {
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(drift * 1.3 + star.phase));
        const y = (star.y - drift * star.speed * 2 + 200) % 100;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${star.x}%`,
              top: `${y}%`,
              width: star.r,
              height: star.r,
              borderRadius: "50%",
              background: i % 9 === 0 ? C.lime : "#cfe0ff",
              opacity: twinkle * 0.8,
              boxShadow: `0 0 ${star.r * 4}px ${i % 9 === 0 ? C.lime : "#9fc0ff"}`,
            }}
          />
        );
      })}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,10,0.55) 100%)" }} />
      <AbsoluteFill
        style={{
          opacity: 0.07,
          mixBlendMode: "overlay",
          backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='${frame % 8}'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`,
          translate: interpolate(frame % 8, [0, 8], ["0px 0px", "37px 21px"]),
        }}
      />
    </AbsoluteFill>
  );
};
