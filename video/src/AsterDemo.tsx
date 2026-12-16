import React from "react";
import { Audio } from "@remotion/media";
import { TransitionSeries, springTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { AbsoluteFill, interpolate, staticFile } from "remotion";
import { LightLeakOverlay } from "./components/Bits";
import { BRAND_FRAMES, Brand } from "./scenes/Brand";
import { HOOK_FRAMES, Hook } from "./scenes/Hook";
import { LAB_FRAMES, Lab } from "./scenes/Lab";
import { LIVE_FRAMES, Live } from "./scenes/Live";
import { MODELS_FRAMES, Models } from "./scenes/Models";
import { OUTRO_FRAMES, Outro } from "./scenes/Outro";
import { SIM_FRAMES, Simulado } from "./scenes/Simulado";
import { UPLOAD_FRAMES, Upload } from "./scenes/Upload";

const T = 18; // duração de cada transição que sobrepõe as cenas
const timing = springTiming({ config: { damping: 200 }, durationInFrames: T });

// três transições com sobreposição (Marca→Envio, Ao vivo→Modelos, Simulado→Lab); o resto são cortes com light leak
export const DEMO_FRAMES = HOOK_FRAMES + BRAND_FRAMES + UPLOAD_FRAMES + LIVE_FRAMES + MODELS_FRAMES + SIM_FRAMES + LAB_FRAMES + OUTRO_FRAMES - 3 * T;

export const AsterDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#06123a" }}>
    <TransitionSeries>
      <TransitionSeries.Sequence name="Abertura" durationInFrames={HOOK_FRAMES}>
        <Hook />
      </TransitionSeries.Sequence>
      <TransitionSeries.Overlay durationInFrames={30}>
        <LightLeakOverlay seed={2} hueShift={180} />
      </TransitionSeries.Overlay>
      <TransitionSeries.Sequence name="Marca" durationInFrames={BRAND_FRAMES}>
        <Brand />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={timing} />
      <TransitionSeries.Sequence name="Envio em lote" durationInFrames={UPLOAD_FRAMES}>
        <Upload />
      </TransitionSeries.Sequence>
      <TransitionSeries.Overlay durationInFrames={28}>
        <LightLeakOverlay seed={5} hueShift={200} />
      </TransitionSeries.Overlay>
      <TransitionSeries.Sequence name="Investigação ao vivo (SSE)" durationInFrames={LIVE_FRAMES}>
        <Live />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={timing} />
      <TransitionSeries.Sequence name="Modelos" durationInFrames={MODELS_FRAMES}>
        <Models />
      </TransitionSeries.Sequence>
      <TransitionSeries.Overlay durationInFrames={28}>
        <LightLeakOverlay seed={9} hueShift={160} />
      </TransitionSeries.Overlay>
      <TransitionSeries.Sequence name="Simulado" durationInFrames={SIM_FRAMES}>
        <Simulado />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={timing} />
      <TransitionSeries.Sequence name="Laboratório" durationInFrames={LAB_FRAMES}>
        <Lab />
      </TransitionSeries.Sequence>
      <TransitionSeries.Overlay durationInFrames={30}>
        <LightLeakOverlay seed={3} hueShift={120} />
      </TransitionSeries.Overlay>
      <TransitionSeries.Sequence name="Fim" durationInFrames={OUTRO_FRAMES}>
        <Outro />
      </TransitionSeries.Sequence>
    </TransitionSeries>
    <Audio
      src={staticFile("sfx/trilha.mp3")}
      volume={(f) => interpolate(f, [0, 20, DEMO_FRAMES - 60, DEMO_FRAMES], [0, 0.2, 0.2, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
      loop
    />
  </AbsoluteFill>
);
