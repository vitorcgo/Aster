import React from "react";
import { Video } from "@remotion/media";
import { Audio } from "@remotion/media";
import { Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, FPS, geist } from "../theme";

/** Um pedaço do vídeo gravado: de `from` a `to` (segundos da gravação), na velocidade `rate`. */
export type Cut = { from: number; to: number; rate: number };

export const cutFrames = (cut: Cut) => Math.round(((cut.to - cut.from) / cut.rate) * FPS);
export const cutsFrames = (cuts: Cut[]) => cuts.reduce((sum, cut) => sum + cutFrames(cut), 0);

/** Em que quadro da cena aparece o instante `t` da gravação (ou null se ele foi cortado). */
export function outFrame(cuts: Cut[], t: number): number | null {
  let acc = 0;
  for (const cut of cuts) {
    if (t >= cut.from && t <= cut.to) return acc + Math.round(((t - cut.from) / cut.rate) * FPS);
    acc += cutFrames(cut);
  }
  return null;
}

/** Câmera: pontos de zoom ao longo da cena. x e y dizem onde olhar (0 a 1 da tela gravada). */
export type Shot = { f: number; zoom: number; x: number; y: number };

const ease = Easing.bezier(0.45, 0, 0.2, 1);

export const Footage: React.FC<{
  src: string;
  cuts: Cut[];
  shots?: Shot[];
  clicks?: number[];
  width?: number;
  tilt?: number;
  url?: string;
}> = ({ src, cuts, shots = [{ f: 0, zoom: 1, x: 0.5, y: 0.5 }], clicks = [], width = 1560, tilt = 0, url = "aster.app" }) => {
  const frame = useCurrentFrame();
  const height = (width * 9) / 16;
  const frames = shots.map((shot) => shot.f);
  const pick = (key: "zoom" | "x" | "y") =>
    shots.length === 1 ? shots[0][key] : interpolate(frame, frames, shots.map((shot) => shot[key]), { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const zoom = pick("zoom");
  const fx = pick("x");
  const fy = pick("y");
  // mantém o ponto de foco no centro da janela sem mostrar borda vazia
  // (a escala é aplicada no centro; o deslocamento não é escalado)
  const maxShift = Math.max(0, (zoom - 1) / 2);
  const tx = Math.max(-maxShift, Math.min(maxShift, (0.5 - fx) * zoom)) * width;
  const ty = Math.max(-maxShift, Math.min(maxShift, (0.5 - fy) * zoom)) * height;

  let acc = 0;
  const sequences = cuts.map((cut, index) => {
    const duration = cutFrames(cut);
    const node = (
      <Sequence key={index} from={acc} durationInFrames={duration} layout="none">
        <Video src={staticFile(src)} trimBefore={Math.round(cut.from * FPS)} playbackRate={cut.rate} muted style={{ width, height, display: "block" }} />
      </Sequence>
    );
    acc += duration;
    return node;
  });

  return (
    <div
      style={{
        width,
        borderRadius: 22,
        overflow: "hidden",
        background: "#0b1a4d",
        boxShadow: "0 40px 120px rgba(0,0,20,0.65), 0 0 0 1.5px rgba(160,190,255,0.28), 0 0 80px rgba(29,107,255,0.25)",
        rotate: `${tilt}deg`,
      }}
    >
      <div style={{ height: 46, display: "flex", alignItems: "center", gap: 10, padding: "0 20px", background: "linear-gradient(#13277a, #0e1f62)", borderBottom: "1px solid rgba(160,190,255,0.18)" }}>
        {["#ff5f57", "#febc2e", "#28c840"].map((color) => (
          <span key={color} style={{ width: 13, height: 13, borderRadius: "50%", background: color }} />
        ))}
        <div style={{ marginLeft: 18, flex: 1, maxWidth: 520, height: 28, borderRadius: 14, background: "rgba(6,18,58,0.7)", color: C.muted, fontFamily: geist, fontSize: 15, display: "flex", alignItems: "center", padding: "0 14px", gap: 8 }}>
          <span style={{ color: C.mint }}>●</span>
          {url}
        </div>
      </div>
      <div style={{ width, height, overflow: "hidden", position: "relative" }}>
        <div style={{ width, height, position: "relative", scale: String(zoom), translate: `${tx}px ${ty}px` }}>
          {/* último quadro do clipe fica por baixo: depois do fim do corte a janela não fica vazia */}
          {frame >= acc - 1 ? <Img src={staticFile(src.replace(/\.mp4$/, "-last.jpg"))} style={{ position: "absolute", inset: 0, width, height }} /> : null}
          <div style={{ position: "relative" }}>{sequences}</div>
        </div>
      </div>
      {clicks.map((t, index) => {
        const at = outFrame(cuts, t);
        return at === null ? null : (
          <Sequence key={`c${index}`} from={at} durationInFrames={10} layout="none">
            <Audio src={staticFile("sfx/click.wav")} volume={0.55} />
          </Sequence>
        );
      })}
    </div>
  );
};
