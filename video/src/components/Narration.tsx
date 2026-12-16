import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, FPS, geist } from "../theme";

export type Word = { w: string; s: number; e: number };

/** Legenda palavra a palavra: frases curtas, a palavra falada acende em verde-limão. */
const Captions: React.FC<{ words: Word[] }> = ({ words }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  // quebra em frases de até ~6 palavras, respeitando a pontuação
  const lines: Word[][] = [];
  let line: Word[] = [];
  words.forEach((word, index) => {
    line.push(word);
    const next = words[index + 1];
    // quebra na pausa da fala (vírgula, ponto) ou a cada 6 palavras
    if (line.length >= 6 || (next && next.s - word.e > 0.25) || /[.,:;?!]$/.test(word.w)) {
      lines.push(line);
      line = [];
    }
  });
  if (line.length) lines.push(line);
  const current = lines.find((item, index) => {
    const next = lines[index + 1];
    return t >= item[0].s - 0.05 && (next ? t < next[0].s - 0.05 : t < item[item.length - 1].e + 0.6);
  });
  if (!current) return null;
  const start = current[0].s * FPS;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 54, pointerEvents: "none" }}>
      <div
        style={{
          fontFamily: geist,
          fontWeight: 700,
          fontSize: 46,
          letterSpacing: -0.5,
          padding: "12px 26px",
          borderRadius: 18,
          background: "rgba(4,10,38,0.72)",
          boxShadow: "0 12px 40px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(160,190,255,0.18)",
          color: C.white,
          display: "flex",
          gap: 12,
          opacity: interpolate(frame, [start - 2, start + 4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          translate: interpolate(frame, [start - 2, start + 6], ["0px 14px", "0px 0px"], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) }),
        }}
      >
        {current.map((word, index) => {
          const active = t >= word.s && t < word.e + 0.08;
          const spoken = t >= word.s;
          return (
            <span key={index} style={{ color: active ? C.lime : spoken ? C.white : "rgba(244,247,255,0.55)", textShadow: active ? `0 0 18px ${C.lime}88` : "none" }}>
              {word.w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** A fala de uma cena e a legenda dela, a partir de `from` quadros. */
export const Narration: React.FC<{ id: string; words: Word[]; from?: number; volume?: number }> = ({ id, words, from = 0, volume = 1 }) => {
  const last = words[words.length - 1];
  const duration = Math.ceil(((last ? last.e : 1) + 0.8) * FPS);
  return (
    <Sequence from={from} durationInFrames={duration} layout="absolute-fill" name={`Narração ${id}`}>
      <Audio src={staticFile(`voz/${id}.mp3`)} volume={volume} />
      <Captions words={words} />
    </Sequence>
  );
};
