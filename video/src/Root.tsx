import React from "react";
import { Composition, Folder } from "remotion";
import { AsterDemo, DEMO_FRAMES } from "./AsterDemo";
import { BRAND_FRAMES, Brand } from "./scenes/Brand";
import { HOOK_FRAMES, Hook } from "./scenes/Hook";
import { LAB_FRAMES, Lab } from "./scenes/Lab";
import { LIVE_FRAMES, Live } from "./scenes/Live";
import { MODELS_FRAMES, Models } from "./scenes/Models";
import { OUTRO_FRAMES, Outro } from "./scenes/Outro";
import { SIM_FRAMES, Simulado } from "./scenes/Simulado";
import { UPLOAD_FRAMES, Upload } from "./scenes/Upload";
import { FPS } from "./theme";

const size = { width: 1920, height: 1080, fps: FPS };

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="AsterDemo" component={AsterDemo} durationInFrames={DEMO_FRAMES} {...size} />
    <Folder name="Cenas">
      <Composition id="Abertura" component={Hook} durationInFrames={HOOK_FRAMES} {...size} />
      <Composition id="Marca" component={Brand} durationInFrames={BRAND_FRAMES} {...size} />
      <Composition id="Envio" component={Upload} durationInFrames={UPLOAD_FRAMES} {...size} />
      <Composition id="AoVivo" component={Live} durationInFrames={LIVE_FRAMES} {...size} />
      <Composition id="Modelos" component={Models} durationInFrames={MODELS_FRAMES} {...size} />
      <Composition id="Simulado" component={Simulado} durationInFrames={SIM_FRAMES} {...size} />
      <Composition id="Laboratorio" component={Lab} durationInFrames={LAB_FRAMES} {...size} />
      <Composition id="Fim" component={Outro} durationInFrames={OUTRO_FRAMES} {...size} />
    </Folder>
  </>
);
