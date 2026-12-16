import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { Sfx } from "../components/Bits";
import { Narration } from "../components/Narration";
import { C, geist } from "../theme";
import s2 from "../voz/s2.json";

export const BRAND_FRAMES = 180;

/** O Aster entra em cena: mascote com mola, anéis de luz e o nome. */
export const Brand: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - 6, fps, config: { damping: 9, stiffness: 140 } });
  const float = Math.sin(frame / 14) * 10;
  return (
    <AbsoluteFill style={{ fontFamily: geist }}>
      <Backdrop hue={-8} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        {[0, 1, 2].map((ring) => {
          const p = interpolate(frame, [6 + ring * 7, 50 + ring * 7], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) });
          return (
            <div
              key={ring}
              style={{
                position: "absolute",
                width: 300 + p * 900,
                height: 300 + p * 900,
                borderRadius: "50%",
                border: `${3 - ring}px solid ${ring === 1 ? C.mint : C.lime}`,
                opacity: (1 - p) * 0.8,
                translate: "0px -90px",
              }}
            />
          );
        })}
        <Img
          src={staticFile("mascot/success.png")}
          style={{
            width: 360,
            height: 360,
            scale: String(pop),
            translate: `0px ${-110 + float}px`,
            filter: `drop-shadow(0 0 ${40 + 20 * Math.sin(frame / 10)}px rgba(70,208,143,0.55))`,
          }}
        />
        <div style={{ position: "absolute", top: 640, display: "flex", gap: 2 }}>
          {"Aster".split("").map((letter, i) => {
            const enter = spring({ frame: frame - 18 - i * 3, fps, config: { damping: 12, stiffness: 170 } });
            return (
              <span key={i} style={{ fontSize: 170, fontWeight: 800, letterSpacing: -6, color: C.white, display: "inline-block", opacity: enter, translate: `0px ${(1 - enter) * 60}px`, textShadow: "0 12px 60px rgba(29,107,255,0.6)" }}>
                {letter}
              </span>
            );
          })}
        </div>
        <div
          style={{
            position: "absolute",
            top: 850,
            fontSize: 46,
            fontWeight: 500,
            color: C.muted,
            opacity: interpolate(frame, [40, 56], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            translate: interpolate(frame, [40, 60], ["0px 20px", "0px 0px"], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) }),
          }}
        >
          o agente de estudos que lê <span style={{ color: C.lime, fontWeight: 700 }}>os materiais do seu professor</span>
        </div>
      </AbsoluteFill>
      <Sfx at={4} src="pop" volume={0.8} />
      <Sfx at={8} src="ding" volume={0.25} />
      <Narration id="s2" words={s2} from={8} />
    </AbsoluteFill>
  );
};
