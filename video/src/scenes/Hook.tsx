import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { Sfx } from "../components/Bits";
import { Narration } from "../components/Narration";
import { C, geist, mono } from "../theme";
import s1 from "../voz/s1.json";

export const HOOK_FRAMES = 240;

const SLIDES = new Array(16).fill(0).map((_, i) => ({
  src: `slides/${String(i).padStart(2, "0")}.png`,
  // de onde o slide vem e onde ele cai na pilha
  fromX: (random(`fx${i}`) - 0.5) * 2600,
  fromY: (random(`fy${i}`) > 0.5 ? 1 : -1) * (700 + random(`fyy${i}`) * 400),
  x: (random(`x${i}`) - 0.5) * 900,
  y: (random(`y${i}`) - 0.5) * 360 + 70,
  rot: (random(`r${i}`) - 0.5) * 34,
  at: 8 + i * 7,
}));

/** "Semana de prova": os PDFs e slides do professor caindo numa pilha, com o contador subindo. */
export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const count = Math.round(interpolate(frame, [60, 150], [0, 15], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.3, 0, 0.2, 1) }));
  const push = interpolate(frame, [0, HOOK_FRAMES], [1, 1.12]);
  const shake = frame > 175 && frame < 200 ? Math.sin(frame * 2.3) * 6 : 0;
  return (
    <AbsoluteFill style={{ fontFamily: geist, overflow: "hidden" }}>
      <Backdrop />
      <AbsoluteFill style={{ scale: String(push), perspective: 1600 }}>
        {SLIDES.map((slide, i) => {
          const land = spring({ frame: frame - slide.at, fps, config: { damping: 15, stiffness: 90, mass: 0.9 } });
          const blur = interpolate(frame, [150, 210], [0, 7], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          return (
            <Img
              key={i}
              src={staticFile(slide.src)}
              style={{
                position: "absolute",
                left: 960 - 230,
                top: 540 - 130,
                width: 460,
                borderRadius: 10,
                boxShadow: "0 24px 60px rgba(0,0,20,0.55)",
                opacity: frame < slide.at ? 0 : 0.95,
                filter: `blur(${blur}px) brightness(${1 - blur * 0.05})`,
                translate: `${slide.fromX + (slide.x + shake - slide.fromX) * land}px ${slide.fromY + (slide.y - slide.fromY) * land}px`,
                rotate: `${slide.rot * land + (1 - land) * 80}deg`,
              }}
            />
          );
        })}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, rgba(6,18,58,${interpolate(frame, [140, 200], [0.15, 0.7], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}) 0%, transparent 75%)` }} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 10 }}>
        <div
          style={{
            fontSize: 132,
            fontWeight: 800,
            letterSpacing: -4,
            color: C.white,
            textShadow: "0 10px 50px rgba(0,0,30,0.8)",
            opacity: interpolate(frame, [4, 16, 52, 62], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            scale: String(interpolate(frame, [4, 20], [1.25, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) })),
          }}
        >
          Semana de prova.
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 26, opacity: interpolate(frame, [60, 70], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), marginTop: -150 }}>
          <span style={{ fontFamily: mono, fontWeight: 600, fontSize: 230, color: C.lime, textShadow: `0 0 60px ${C.lime}66`, minWidth: 260, textAlign: "right" }}>{count}</span>
          <span style={{ fontSize: 92, fontWeight: 800, color: C.white, letterSpacing: -2, textShadow: "0 10px 40px rgba(0,0,30,0.8)" }}>PDFs e slides</span>
        </div>
        <div
          style={{
            fontSize: 70,
            fontWeight: 700,
            color: C.white,
            opacity: interpolate(frame, [168, 180], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            translate: interpolate(frame, [168, 186], ["0px 30px", "0px 0px"], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) }),
            textShadow: "0 10px 40px rgba(0,0,30,0.9)",
          }}
        >
          e quase nenhum tempo para ler tudo.
        </div>
      </AbsoluteFill>
      {new Array(15).fill(0).map((_, i) => (
        <Sfx key={i} at={60 + Math.round((i / 15) * 88)} src="tick" volume={0.25} />
      ))}
      <Sfx at={2} src="whoosh" volume={0.5} />
      <Narration id="s1" words={s1} from={6} />
    </AbsoluteFill>
  );
};
