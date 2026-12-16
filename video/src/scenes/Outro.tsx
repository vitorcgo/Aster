import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { LogoDisc, Sfx } from "../components/Bits";
import { Narration } from "../components/Narration";
import { C, geist, mono } from "../theme";
import s9 from "../voz/s9.json";

export const OUTRO_FRAMES = 210;
const LOGOS = ["gemini", "openai", "nvidia", "qwen", "kimi", "deepseek", "meta", "mistral"];

export const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - 4, fps, config: { damping: 10, stiffness: 150 } });
  const fadeOut = interpolate(frame, [OUTRO_FRAMES - 24, OUTRO_FRAMES], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ fontFamily: geist }}>
      <Backdrop hue={-6} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 40, scale: String(pop) }}>
          <Img src={staticFile("mascot/success.png")} style={{ width: 280, height: 280, translate: `0px ${Math.sin(frame / 12) * 8}px` }} />
          <span style={{ fontSize: 210, fontWeight: 800, letterSpacing: -8, color: C.white, textShadow: "0 12px 60px rgba(29,107,255,0.6)" }}>Aster</span>
        </div>
        <div
          style={{
            fontSize: 58,
            fontWeight: 700,
            color: C.white,
            marginTop: 10,
            opacity: interpolate(frame, [16, 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            translate: interpolate(frame, [16, 34], ["0px 24px", "0px 0px"], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) }),
          }}
        >
          Estude pelo material <span style={{ color: C.lime }}>do seu professor.</span>
        </div>
        <div style={{ display: "flex", gap: 18, marginTop: 56 }}>
          {LOGOS.map((name, i) => {
            const enter = spring({ frame: frame - 34 - i * 3, fps, config: { damping: 14 } });
            return <LogoDisc key={name} name={name} size={78} style={{ opacity: enter, scale: String(enter) }} />;
          })}
        </div>
        <div
          style={{
            marginTop: 50,
            fontFamily: mono,
            fontSize: 38,
            color: C.white,
            padding: "14px 30px",
            borderRadius: 16,
            background: "rgba(4,10,38,0.7)",
            boxShadow: `inset 0 0 0 1.5px ${C.lime}88`,
            opacity: interpolate(frame, [56, 68], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          }}
        >
          github.com/<span style={{ color: C.lime }}>vitorcgo/Aster</span>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "#020618", opacity: fadeOut }} />
      <Sfx at={4} src="pop" volume={0.7} />
      <Sfx at={10} src="ding" volume={0.3} />
      <Narration id="s9" words={s9} from={14} />
    </AbsoluteFill>
  );
};
