import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { Kicker, LogoDisc, Sfx } from "../components/Bits";
import { Cut, Footage, Shot, cutsFrames } from "../components/Footage";
import { Narration, Word } from "../components/Narration";
import { C, FPS, geist, mono } from "../theme";
import s6 from "../voz/s6.json";

// gravação real: aba NVIDIA, chave colada, lista de modelos com os logos, teste do Qwen e a fila montada
const CUTS: Cut[] = [
  { from: 7.5, to: 21.5, rate: 2.4 },
  { from: 32.5, to: 46.8, rate: 2.4 },
  { from: 56.0, to: 71.6, rate: 3.2 },
];
const CLICKS = [8.92, 14.33, 19.04, 38.9, 46.56, 57.02, 67.39];
export const MODELS_FRAMES = cutsFrames(CUTS) + 8;

const VOICE_AT = 10;
const wordAt = (text: string, nth = 0) => {
  const found = (s6 as Word[]).filter((word) => word.w.toLowerCase().startsWith(text.toLowerCase()))[nth];
  return VOICE_AT + Math.round((found ? found.s : 0) * FPS);
};

const HERO = [
  { name: "gemini", label: "Gemini", at: wordAt("Gemini") },
  { name: "openai", label: "ChatGPT", at: wordAt("ChatGPT") },
  { name: "nvidia", label: "NVIDIA", at: wordAt("NVIDIA") },
  { name: "qwen", label: "Qwen 4", at: wordAt("Qwen") },
  { name: "kimi", label: "Kimi K3.1", at: wordAt("Kimi") },
  { name: "nvidia", label: "Nemotron", at: wordAt("Nemotron") },
];
const CROWD = ["deepseek", "meta", "mistral", "google", "minimax", "zai", "stepfun", "microsoft", "perplexity"];
const CROWD_AT = wordAt("dezenas");
const QUEUE_AT = wordAt("fila");
const FAIL_AT = wordAt("cair");
const NEXT_AT = wordAt("assume");

const SHOTS: Shot[] = [
  { f: 0, zoom: 1.0, x: 0.5, y: 0.5 },
  { f: 40, zoom: 1.85, x: 0.84, y: 0.45 },
  { f: 175, zoom: 1.85, x: 0.84, y: 0.7 },
  { f: 360, zoom: 1.85, x: 0.84, y: 0.62 },
  { f: MODELS_FRAMES, zoom: 1.85, x: 0.84, y: 0.35 },
];

const QUEUE = [
  { name: "qwen", model: "qwen4-35b-a3b" },
  { name: "kimi", model: "kimi-k3.1-pro" },
  { name: "nvidia", model: "nemotron-3-ultra" },
];

export const Models: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const heroOut = interpolate(frame, [QUEUE_AT - 16, QUEUE_AT], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const queueIn = spring({ frame: frame - QUEUE_AT, fps, config: { damping: 16 } });
  return (
    <AbsoluteFill style={{ fontFamily: geist }}>
      <Backdrop hue={-14} />
      <Kicker n="03" label="Escolha o modelo" />
      {/* direita: o painel de modelos de verdade */}
      <div style={{ position: "absolute", right: 70, top: 200, rotate: "1deg" }}>
        <Footage src="clips/models.mp4" cuts={CUTS} shots={SHOTS} clicks={CLICKS} width={1000} url="aster · modelos de IA" />
      </div>
      {/* esquerda: os logos entram na hora em que são falados */}
      <div style={{ position: "absolute", left: 90, top: 190, width: 720, height: 700, opacity: 1 - heroOut, scale: String(1 - 0.1 * heroOut) }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 220px)", gap: 30 }}>
          {HERO.map((item, i) => {
            const enter = spring({ frame: frame - item.at, fps, config: { damping: 11, stiffness: 160 } });
            return (
              <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: enter, scale: String(0.4 + 0.6 * enter), translate: `0px ${(1 - enter) * 40}px` }}>
                <LogoDisc name={item.name} size={150} style={{ boxShadow: `inset 0 0 0 1.5px rgba(170,200,255,0.3), 0 16px 40px rgba(0,0,20,0.45), 0 0 ${30 * enter}px rgba(214,255,74,${0.25 * enter})` }} />
                <span style={{ color: C.white, fontWeight: 700, fontSize: 32 }}>{item.label}</span>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 40, width: 700 }}>
          {CROWD.map((name, i) => {
            const enter = spring({ frame: frame - CROWD_AT - i * 3, fps, config: { damping: 14 } });
            return <LogoDisc key={name} name={name} size={64} style={{ opacity: enter * 0.85, scale: String(enter) }} />;
          })}
          <span style={{ color: C.muted, fontSize: 28, alignSelf: "center", opacity: interpolate(frame, [CROWD_AT + 30, CROWD_AT + 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>+ dezenas pela NVIDIA</span>
        </div>
      </div>
      {/* a fila: se um modelo cai, o próximo assume com o que já foi achado */}
      <div style={{ position: "absolute", left: 90, top: 260, width: 720, opacity: queueIn, translate: `${(1 - queueIn) * -80}px 0px` }}>
        <div style={{ color: C.muted, fontFamily: mono, fontSize: 26, letterSpacing: 2, marginBottom: 26 }}>SUA FILA DE MODELOS</div>
        {QUEUE.map((item, i) => {
          const failed = i === 0 && frame >= FAIL_AT;
          const active = i === 0 ? frame < FAIL_AT : i === 1 && frame >= NEXT_AT - 6;
          const shake = i === 0 && frame >= FAIL_AT && frame < FAIL_AT + 12 ? Math.sin(frame * 3) * 8 : 0;
          const enter = spring({ frame: frame - QUEUE_AT - i * 6, fps, config: { damping: 15 } });
          return (
            <div key={item.model} style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 22, opacity: enter, translate: `${shake}px 0px` }}>
              <span style={{ fontFamily: mono, fontSize: 30, color: C.muted, width: 30 }}>{i + 1}</span>
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  gap: 20,
                  padding: "18px 24px",
                  borderRadius: 20,
                  background: active ? "rgba(214,255,74,0.16)" : "rgba(12,26,80,0.85)",
                  boxShadow: active ? `inset 0 0 0 2px ${C.lime}, 0 0 40px rgba(214,255,74,0.3)` : failed ? "inset 0 0 0 2px #ff5a6e" : "inset 0 0 0 1.5px rgba(170,200,255,0.25)",
                  opacity: failed ? 0.55 : 1,
                }}
              >
                <Img src={staticFile(`logos/${item.name}.svg`)} style={{ width: 52, height: 52 }} />
                <span style={{ fontFamily: mono, fontSize: 32, color: C.white, textDecoration: failed ? "line-through" : "none" }}>{item.model}</span>
                <span style={{ marginLeft: "auto", fontSize: 26, fontWeight: 700, color: failed ? "#ff8a98" : active ? C.lime : C.muted }}>{failed ? "fora do ar" : active ? "respondendo" : "reserva"}</span>
              </div>
            </div>
          );
        })}
        <div style={{ marginTop: 18, fontSize: 30, color: C.white, opacity: interpolate(frame, [NEXT_AT, NEXT_AT + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), translate: interpolate(frame, [NEXT_AT, NEXT_AT + 14], ["0px 20px", "0px 0px"], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) }) }}>
          ↳ o próximo continua <b style={{ color: C.lime }}>com as fontes já achadas</b>
        </div>
      </div>
      {HERO.map((item, i) => <Sfx key={i} at={item.at} src="pop" volume={0.35} />)}
      <Sfx at={FAIL_AT} src="tick" volume={0.5} />
      <Sfx at={NEXT_AT} src="ding" volume={0.25} />
      <Narration id="s6" words={s6} from={VOICE_AT} />
    </AbsoluteFill>
  );
};
