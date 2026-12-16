import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { Callout, Kicker, Sfx } from "../components/Bits";
import { Cut, Footage, Shot, cutsFrames, outFrame } from "../components/Footage";
import { Narration } from "../components/Narration";
import s7 from "../voz/s7.json";

// gravação real: prova antiga em Word enviada, análise do formato e dos temas, 5 questões montadas e corrigidas
const CUTS: Cut[] = [
  { from: 2.6, to: 9.0, rate: 2.0 },
  { from: 25.8, to: 37.6, rate: 2.6 },
  { from: 37.6, to: 78.5, rate: 9.0 },
  { from: 80.8, to: 95.6, rate: 2.3 },
];
const CLICKS = [3.48, 7.36, 33.54, 37.15, 82.02, 88.65, 91.79];
export const SIM_FRAMES = cutsFrames(CUTS) + 8;

const ANALYSIS = outFrame(CUTS, 25.8) ?? 96;
const BUILD = outFrame(CUTS, 37.6) ?? 232;
const QUIZ = outFrame(CUTS, 80.8) ?? 368;
const ANSWERED = outFrame(CUTS, 91.9) ?? 500;

const SHOTS: Shot[] = [
  { f: 0, zoom: 1.3, x: 0.42, y: 0.5 },
  { f: ANALYSIS - 8, zoom: 1.3, x: 0.42, y: 0.6 },
  { f: ANALYSIS + 10, zoom: 1.35, x: 0.45, y: 0.5 },
  { f: BUILD - 10, zoom: 1.35, x: 0.45, y: 0.62 },
  { f: BUILD + 12, zoom: 1.2, x: 0.5, y: 0.32 },
  { f: QUIZ - 6, zoom: 1.2, x: 0.5, y: 0.32 },
  { f: QUIZ + 14, zoom: 1.3, x: 0.5, y: 0.4 },
  { f: ANSWERED, zoom: 1.3, x: 0.5, y: 0.5 },
];

export const Simulado: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Backdrop hue={10} />
      <Kicker n="04" label="Simule a prova" />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ translate: "0px 30px", rotate: `${interpolate(frame, [0, SIM_FRAMES], [0.8, -0.6])}deg` }}>
          <Footage src="clips/sim.mp4" cuts={CUTS} shots={SHOTS} clicks={CLICKS} width={1560} url="aster · simulados" />
        </div>
      </AbsoluteFill>
      <Callout at={ANALYSIS + 10} icon="🔍" style={{ right: 90, top: 170 }} until={BUILD - 6}>lê o formato e os temas da sua prova</Callout>
      <Callout at={BUILD + 10} icon="✍" style={{ left: 90, bottom: 180 }} until={QUIZ - 6}>questões inéditas, de páginas sorteadas</Callout>
      <Callout at={ANSWERED + 6} icon="💡" style={{ right: 90, top: 170 }}>gabarito comentado + página para revisar</Callout>
      <Sfx at={BUILD} src="riser" volume={0.35} />
      <Sfx at={QUIZ} src="ding" volume={0.25} />
      <Narration id="s7" words={s7} from={10} />
    </AbsoluteFill>
  );
};
