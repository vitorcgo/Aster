import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { Callout, Kicker, Sfx } from "../components/Bits";
import { Cut, Footage, Shot, cutsFrames, outFrame } from "../components/Footage";
import { Narration } from "../components/Narration";
import { C, geist, mono } from "../theme";
import s4 from "../voz/s4.json";
import s5 from "../voz/s5.json";

// gravação real com o Qwen 4 (NVIDIA): botão Web desligado em 2,5 s, pergunta enviada em 10,8 s,
// investigação ao vivo até a resposta em 54,2 s e o clique na citação em 61,5 s
const CUTS: Cut[] = [
  { from: 1.9, to: 11.0, rate: 1.9 },
  { from: 11.0, to: 54.4, rate: 4.4 },
  { from: 54.4, to: 64.1, rate: 1.35 },
];
const CLICKS = [2.47, 5.13, 10.64, 61.51];
export const LIVE_FRAMES = cutsFrames(CUTS) + 10;

const SENT = outFrame(CUTS, 11.0) ?? 140;
const ANSWER = outFrame(CUTS, 54.4) ?? 450;
const CHIP = outFrame(CUTS, 61.5) ?? 600;

const SHOTS: Shot[] = [
  { f: 0, zoom: 1.4, x: 0.5, y: 0.56 },
  { f: SENT - 10, zoom: 1.4, x: 0.5, y: 0.56 },
  { f: SENT + 16, zoom: 1.0, x: 0.5, y: 0.5 },
  { f: SENT + 70, zoom: 1.32, x: 0.68, y: 0.22 },
  { f: ANSWER - 30, zoom: 1.32, x: 0.72, y: 0.22 },
  { f: ANSWER + 10, zoom: 1.0, x: 0.5, y: 0.5 },
  { f: ANSWER + 60, zoom: 1.45, x: 0.2, y: 0.55 },
  { f: CHIP - 10, zoom: 1.45, x: 0.2, y: 0.7 },
  { f: CHIP + 25, zoom: 1.3, x: 0.68, y: 0.62 },
];

// eventos reais de uma pergunta, na ordem em que o servidor mandou
const EVENTS: { type: string; data: string; color: string }[] = [
  { type: "run_started", data: '{"model":"qwen/qwen4-35b-a3b","provider":"nvidia"}', color: "#9fc0ff" },
  { type: "tool_call", data: '{"tool":"buscar_nos_materiais","consulta":"precisão e revocação…"}', color: C.lime },
  { type: "search_results", data: '{"hits":[{"doc":"Aula 08","page":4}]}', color: C.mint },
  { type: "agent_thinking", data: '{"step":1}', color: "#9fc0ff" },
  { type: "agent_thought", data: '{"text":"Preciso ler a página 4 da aula 08…"}', color: "#c7b5ff" },
  { type: "tool_call", data: '{"tool":"buscar_nos_materiais","consulta":"curva ROC AUC limiar"}', color: C.lime },
  { type: "search_results", data: '{"hits":[{"page":3},{"page":4},{"page":2}]}', color: C.mint },
  { type: "tool_call", data: '{"tool":"ler_pagina","material":"Aula 08","pagina":3}', color: C.lime },
  { type: "page_read", data: '{"title":"Precisão e revocação","page":3}', color: C.mint },
  { type: "tool_call", data: '{"tool":"ler_pagina","material":"Aula 08","pagina":4}', color: C.lime },
  { type: "page_read", data: '{"title":"Curva ROC e AUC","page":4}', color: C.mint },
  { type: "tool_call", data: '{"tool":"responder","citacoes":6}', color: C.lime },
  { type: "answer_check", data: '{"ok":true,"message":"6 citações conferidas no acervo"}', color: "#ffd37a" },
  { type: "answer_ready", data: '{"blocks":2,"sources":6,"steps":3}', color: C.lime },
];

const SsePanel: React.FC<{ start: number; end: number }> = ({ start, end }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - start, fps, config: { damping: 18, stiffness: 120 } });
  const leave = interpolate(frame, [end, end + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const span = end - start - 30;
  const shown = EVENTS.filter((_, i) => frame >= start + 18 + (i / EVENTS.length) * span);
  const pulse = 0.5 + 0.5 * Math.sin(frame / 4);
  return (
    <div
      style={{
        position: "absolute",
        right: 70,
        top: 150,
        width: 640,
        height: 760,
        borderRadius: 24,
        background: "rgba(4,10,38,0.92)",
        boxShadow: "0 30px 90px rgba(0,0,0,0.55), inset 0 0 0 1.5px rgba(160,190,255,0.25), 0 0 60px rgba(214,255,74,0.12)",
        fontFamily: mono,
        overflow: "hidden",
        opacity: enter * (1 - leave),
        translate: `${(1 - enter) * 700 + leave * 700}px 0px`,
      }}
    >
      <div style={{ padding: "20px 26px", borderBottom: "1px solid rgba(160,190,255,0.18)", display: "flex", alignItems: "center", gap: 14 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 8, background: "#ff3b5c", color: "white", fontWeight: 600, fontSize: 18, borderRadius: 8, padding: "4px 10px", fontFamily: geist }}>
          <span style={{ width: 10, height: 10, borderRadius: "50%", background: "white", opacity: pulse }} />
          AO VIVO
        </span>
        <span style={{ color: C.white, fontSize: 21 }}>POST /api/tutor/runs</span>
      </div>
      <div style={{ padding: "10px 26px", color: C.muted, fontSize: 19, borderBottom: "1px solid rgba(160,190,255,0.12)" }}>
        content-type: <span style={{ color: C.lime }}>text/event-stream</span>
      </div>
      <div style={{ padding: "14px 26px", display: "flex", flexDirection: "column", gap: 9, justifyContent: "flex-end", height: 560 }}>
        {shown.slice(-11).map((event, i, list) => {
          const index = EVENTS.indexOf(event);
          const at = start + 18 + (index / EVENTS.length) * span;
          const fresh = interpolate(frame, [at, at + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          return (
            <div key={index} style={{ opacity: fresh * (i === list.length - 1 ? 1 : 0.78), translate: `${(1 - fresh) * 30}px 0px`, fontSize: 19, lineHeight: 1.25 }}>
              <div>
                <span style={{ color: C.muted }}>event: </span>
                <span style={{ color: event.color, fontWeight: 600 }}>{event.type}</span>
              </div>
              <div style={{ color: "rgba(220,230,255,0.72)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                <span style={{ color: C.muted }}>data: </span>
                {event.data}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "16px 26px", borderTop: "1px solid rgba(160,190,255,0.18)", color: C.white, fontSize: 20, display: "flex", justifyContent: "space-between", fontFamily: geist }}>
        <span>
          <b style={{ color: C.lime, fontFamily: mono }}>{shown.length}</b> eventos · 1 conexão
        </span>
        <span style={{ color: C.muted }}>sem esperar a resposta inteira</span>
      </div>
    </div>
  );
};

export const Live: React.FC = () => {
  const frame = useCurrentFrame();
  const panelEnd = ANSWER - 4;
  // a janela encolhe para a esquerda enquanto o painel do SSE ocupa a direita
  const side = interpolate(frame, [SENT + 4, SENT + 30, panelEnd, panelEnd + 20], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.45, 0, 0.2, 1) });
  return (
    <AbsoluteFill>
      <Backdrop hue={6} />
      <Kicker n="02" label="Pergunte · investigação ao vivo" />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ translate: `${-330 * side}px ${30 - 10 * side}px`, scale: String(1 - 0.27 * side) }}>
          <Footage src="clips/ask.mp4" cuts={CUTS} shots={SHOTS} clicks={CLICKS} width={1560} url="aster · estudar" />
        </div>
      </AbsoluteFill>
      <SsePanel start={SENT + 6} end={panelEnd} />
      {EVENTS.map((_, i) => (
        <Sfx key={i} at={SENT + 24 + Math.round((i / EVENTS.length) * (panelEnd - SENT - 36))} src="tick" volume={0.18} />
      ))}
      <Callout at={SENT + 24} icon="📡" style={{ left: 110, top: 150 }} until={panelEnd - 10}>Server-Sent Events: cada passo, na hora</Callout>
      <Callout at={ANSWER + 70} icon="📍" style={{ right: 100, top: 160 }} until={CHIP - 8}>página exata, trecho marcado</Callout>
      <Callout at={CHIP + 30} icon="✔" style={{ right: 100, top: 160 }}>citações conferidas no material</Callout>
      <Sfx at={ANSWER} src="ding" volume={0.3} />
      <Narration id="s4" words={s4} from={SENT - 70} />
      <Narration id="s5" words={s5} from={ANSWER + 14} />
    </AbsoluteFill>
  );
};
