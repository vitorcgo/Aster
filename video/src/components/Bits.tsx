import React from "react";
import { Audio } from "@remotion/media";
import { lightLeak } from "@remotion/effects/light-leak";
import { Easing, Img, Sequence, Solid, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, geist, mono } from "../theme";

/** Etiqueta que entra com mola: o destaque de uma particularidade do sistema. */
export const Callout: React.FC<{ at: number; children: React.ReactNode; icon?: string; style?: React.CSSProperties; until?: number }> = ({ at, children, icon, style, until }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - at, fps, config: { damping: 14, stiffness: 160 } });
  const leave = until === undefined ? 0 : interpolate(frame, [until, until + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div
      style={{
        position: "absolute",
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "16px 26px",
        borderRadius: 999,
        background: "linear-gradient(135deg, rgba(214,255,74,0.98), rgba(160,240,90,0.98))",
        color: "#0a1a3f",
        fontFamily: geist,
        fontWeight: 700,
        fontSize: 34,
        boxShadow: "0 18px 50px rgba(0,0,0,0.4), 0 0 40px rgba(214,255,74,0.35)",
        opacity: Math.min(1, enter) * (1 - leave),
        scale: String(0.6 + 0.4 * enter - 0.1 * leave),
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {icon && <span style={{ fontSize: 34 }}>{icon}</span>}
      {children}
    </div>
  );
};

/** Título de capítulo no canto: número e nome, em fonte mono. */
export const Kicker: React.FC<{ n: string; label: string }> = ({ n, label }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        top: 56,
        display: "flex",
        alignItems: "center",
        gap: 16,
        fontFamily: mono,
        fontSize: 26,
        color: C.muted,
        letterSpacing: 2,
        textTransform: "uppercase",
        opacity: interpolate(frame, [4, 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        translate: interpolate(frame, [4, 20], ["-30px 0px", "0px 0px"], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) }),
      }}
    >
      <span style={{ color: "#0a1a3f", background: C.lime, borderRadius: 10, padding: "4px 12px", fontWeight: 600 }}>{n}</span>
      {label}
    </div>
  );
};

/** Som curto em um quadro da cena. */
export const Sfx: React.FC<{ at: number; src: string; volume?: number }> = ({ at, src, volume = 0.6 }) => (
  <Sequence from={Math.max(0, at)} durationInFrames={60} layout="none">
    <Audio src={staticFile(`sfx/${src}.wav`)} volume={volume} />
  </Sequence>
);

/** Vazamento de luz entre cenas (efeito de película), com o whoosh junto. */
export const LightLeakOverlay: React.FC<{ seed?: number; hueShift?: number }> = ({ seed = 0, hueShift = 0 }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, height, width } = useVideoConfig();
  return (
    <>
      <Solid
        width={width}
        height={height}
        effects={[
          lightLeak({
            seed,
            hueShift,
            progress: interpolate(frame, [0, durationInFrames - 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          }),
        ]}
      />
      <Audio src={staticFile("sfx/whoosh.wav")} volume={0.45} />
    </>
  );
};

/** Logo de empresa num disco de vidro. */
export const LogoDisc: React.FC<{ name: string; size?: number; style?: React.CSSProperties }> = ({ name, size = 120, style }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.28,
      background: "linear-gradient(160deg, rgba(40,70,170,0.85), rgba(12,26,80,0.9))",
      boxShadow: "inset 0 0 0 1.5px rgba(170,200,255,0.3), 0 16px 40px rgba(0,0,20,0.45)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      ...style,
    }}
  >
    <Img src={staticFile(`logos/${name}.svg`)} style={{ width: size * 0.56, height: size * 0.56 }} />
  </div>
);
