import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { Callout, Kicker } from "../components/Bits";
import { Cut, Footage, Shot, cutsFrames, outFrame } from "../components/Footage";
import { Narration } from "../components/Narration";
import s8 from "../voz/s8.json";

// gravação real: "Rodar ao vivo" na etapa de SSE e o treino da rede neural reranker, com o mouse
const CUTS: Cut[] = [
  { from: 3.4, to: 10.5, rate: 1.3 },
  { from: 13.6, to: 28.5, rate: 3.2 },
];
const CLICKS = [4.26, 14.43, 21.59];
export const LAB_FRAMES = cutsFrames(CUTS) + 8;
const TRAIN = outFrame(CUTS, 21.6) ?? 200;

const SHOTS: Shot[] = [
  { f: 0, zoom: 1.35, x: 0.4, y: 0.62 },
  { f: 150, zoom: 1.35, x: 0.45, y: 0.62 },
  { f: 175, zoom: 1.0, x: 0.5, y: 0.5 },
  { f: TRAIN - 4, zoom: 1.25, x: 0.5, y: 0.7 },
  { f: LAB_FRAMES, zoom: 1.3, x: 0.48, y: 0.72 },
];

export const Lab: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Backdrop hue={-20} />
      <Kicker n="05" label="Laboratório · veja por dentro" />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ translate: "0px 30px", scale: String(interpolate(frame, [0, LAB_FRAMES], [0.97, 1.02])) }}>
          <Footage src="clips/lab.mp4" cuts={CUTS} shots={SHOTS} clicks={CLICKS} width={1560} url="aster · laboratório" />
        </div>
      </AbsoluteFill>
      <Callout at={26} icon="📡" style={{ right: 90, top: 170 }} until={160}>o SSE cru, evento por evento</Callout>
      <Callout at={TRAIN + 8} icon="🧠" style={{ left: 90, top: 170 }}>rede neural treinando no navegador</Callout>
      <Narration id="s8" words={s8} from={6} />
    </AbsoluteFill>
  );
};
