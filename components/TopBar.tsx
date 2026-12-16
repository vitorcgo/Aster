"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "./Icon";
import { Mascot, type MascotMood } from "./Mascot";
import { ModelSettings, SETTINGS_EVENT } from "./ModelSettings";
import { faviconUrl } from "@/lib/aster";
import { AI_EVENT, loadAI, type VisitorAI } from "@/lib/ai";
import { OPEN_MATERIALS_EVENT, UPLOADS_EVENT } from "@/lib/uploads";
import { MaterialsSheet } from "./MaterialsSheet";

type Health = { mode: "ai" | "local"; materials: number; uploads?: number; passages: number; model: string | null; provider: string | null } | null | "offline";

const PROVIDER_SITE: Record<string, string> = { gemini: "gemini.google.com", openai: "openai.com", nvidia: "nvidia.com" };

const routes = [
  { href: "/", label: "Estudar" },
  { href: "/laboratorio", label: "Laboratório" },
  { href: "/simulados", label: "Simulados" },
];

function prettyModel(model: string) {
  if (!model.startsWith("gemini-")) return model.split("/").pop() ?? model;
  return model.replace(/^gemini-/, "Gemini ").replace(/-/g, " ").replace(/\b([a-z])/g, (letter) => letter.toUpperCase());
}

export function TopBar({ current, mood = "idle", onHome }: { current: "/" | "/simulados" | "/laboratorio"; mood?: MascotMood; onHome?: () => void }) {
  const [health, setHealth] = useState<Health>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [materialsOpen, setMaterialsOpen] = useState(false);
  // as chaves do visitante mandam no que aparece aqui: é com elas que as perguntas dele rodam
  const [own, setOwn] = useState<VisitorAI>({ keys: {}, chain: [] });
  useEffect(() => {
    const sync = () => setOwn(loadAI());
    sync();
    window.addEventListener(AI_EVENT, sync);
    return () => window.removeEventListener(AI_EVENT, sync);
  }, []);
  const ownProviders = Object.keys(own.keys);
  const ownModel = own.chain.find((item) => own.keys[item.provider]) ?? null;

  const load = useCallback((attempt = 0) => {
    fetch("/api/health")
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then(setHealth)
      .catch(() => {
        setHealth("offline");
        if (attempt < 10) window.setTimeout(() => load(attempt + 1), 3000);
      });
  }, []);

  useEffect(() => {
    load();
    const timer = window.setInterval(() => load(), 30000);
    const onChange = () => load();
    const openMaterials = () => setMaterialsOpen(true);
    window.addEventListener(SETTINGS_EVENT, onChange);
    window.addEventListener(UPLOADS_EVENT, onChange);
    window.addEventListener(OPEN_MATERIALS_EVENT, openMaterials);
    return () => { window.clearInterval(timer); window.removeEventListener(SETTINGS_EVENT, onChange); window.removeEventListener(UPLOADS_EVENT, onChange); window.removeEventListener(OPEN_MATERIALS_EVENT, openMaterials); };
  }, [load]);

  return (
    <header className="topbar">
      <Link href="/" className="brand" onClick={onHome} aria-label="Aster, início">
        {/* clicar no mascote só faz ele pular feliz; não volta ao início nem apaga a conversa (o nome continua sendo o link) */}
        <span className="brand-mascot" data-cursor="mascot" onClick={(event) => { event.preventDefault(); event.stopPropagation(); }}><Mascot mood={mood} size={38} /></span>
        <span className="brand-name">Aster</span>
      </Link>
      <nav className="nav" aria-label="Navegação principal">
        {routes.map((route) => {
          const active = route.href === current;
          return (
            <Link key={route.href} href={route.href} className="nav-link" aria-current={active ? "page" : undefined}>
              {active && <motion.span className="nav-pill" layoutId="nav-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="nav-text">{route.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="status">
        {health === null && <span className="status-chip">Conectando</span>}
        {health === "offline" && <span className="status-chip is-bad">API desligada</span>}
        {health && health !== "offline" && (
          <button type="button" className="status-chip status-count status-materials" onClick={() => setMaterialsOpen(true)} aria-haspopup="dialog" title="Enviar e ver seus PDFs e slides">
            <Icon name="book" size={14} />
            <span>{health.materials - (health.uploads ?? 0)} aulas{health.uploads ? ` + ${health.uploads} ${health.uploads === 1 ? "seu" : "seus"}` : ""}</span>
            <Icon name="plus" size={13} strokeWidth={2.4} />
          </button>
        )}
        {ownProviders.length > 0 ? (
          <button type="button" className={`status-chip status-model ${ownModel || own.keys.gemini ? "is-ai" : "is-warn"}`} onClick={() => setSettingsOpen(true)} aria-haspopup="dialog" title="Usando a sua chave">
            <img src={faviconUrl(PROVIDER_SITE[ownModel?.provider ?? ownProviders[0]])} alt="" width="15" height="15" />
            <span>{ownModel ? prettyModel(ownModel.model) : own.keys.gemini ? "Sua chave do Gemini" : "Escolha um modelo"}</span>
            <Icon name="settings" size={15} />
          </button>
        ) : (
        <button type="button" className={`status-chip status-model ${health && health !== "offline" ? (health.mode === "local" ? "is-warn" : "is-ai") : ""}`} onClick={() => setSettingsOpen(true)} aria-haspopup="dialog">
          {health && health !== "offline" && health.provider && <img src={faviconUrl(PROVIDER_SITE[health.provider])} alt="" width="15" height="15" />}
          <span>{health && health !== "offline" ? (health.mode === "local" ? "Coloque sua chave de IA" : prettyModel(health.model ?? "")) : "Modelos"}</span>
          <Icon name="settings" size={15} />
        </button>
        )}
      </div>
      <ModelSettings open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <MaterialsSheet open={materialsOpen} onClose={() => setMaterialsOpen(false)} />
    </header>
  );
}
