import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { Callout, Kicker } from "../components/Bits";
import { Cut, Footage, Shot, cutsFrames, outFrame } from "../components/Footage";
import { Narration } from "../components/Narration";
import s3 from "../voz/s3.json";

// gravação real: 8 arquivos (PPTX e PDF) enviados de uma vez; clique no envio em 2,95 s e tudo pronto em 5,8 s
const CUTS: Cut[] = [{ from: 1.4, to: 11.1, rate: 1.15 }];
const CLICKS = [2.95];
export const UPLOAD_FRAMES = cutsFrames(CUTS) + 6;

const ready = outFrame(CUTS, 5.8) ?? 120;
const SHOTS: Shot[] = [
  { f: 0, zoom: 1.08, x: 0.5, y: 0.55 },
  { f: 40, zoom: 1.45, x: 0.5, y: 0.66 },
  { f: ready - 6, zoom: 1.45, x: 0.5, y: 0.66 },
  { f: ready + 24, zoom: 1.12, x: 0.5, y: 0.5 },
  { f: ready + 120, zoom: 1.7, x: 0.86, y: 0.08 },
];

export const Upload: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Backdrop />
      <Kicker n="01" label="Envie tudo de uma vez" />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", perspective: 2200 }}>
        <div
          style={{
            translate: "0px 30px",
            rotate: `${interpolate(frame, [0, UPLOAD_FRAMES], [-1.2, 0.4])}deg`,
            scale: String(interpolate(frame, [0, 18], [0.9, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) })),
          }}
        >
          <Footage src="clips/upload.mp4" cuts={CUTS} shots={SHOTS} clicks={CLICKS} width={1560} url="aster · estudar" />
        </div>
      </AbsoluteFill>
      <Callout at={22} icon="📄" style={{ left: 90, top: 250 }} until={ready + 30}>PDF · PowerPoint · Word</Callout>
      <Callout at={52} icon="⚡" style={{ right: 90, top: 330 }} until={ready + 30}>até 15 arquivos de uma vez</Callout>
      <Callout at={ready + 8} icon="✅" style={{ left: 120, bottom: 190 }}>8 aulas · 48 páginas prontas para buscar</Callout>
      <Narration id="s3" words={s3} from={8} />
    </AbsoluteFill>
  );
};
