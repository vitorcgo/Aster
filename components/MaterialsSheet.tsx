"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";
import { ACCEPT, MAX_BATCH, MAX_MB, UPLOADS_EVENT, deleteUpload, listUploads, uploadFile, type Upload, type UploadKind } from "@/lib/uploads";

type Sending = { key: string; name: string; error?: string };

/** Área de soltar arquivos: envia um por vez e mostra o andamento e o erro de cada um. */
export function UploadDrop({ kind, onSent, compact = false, label, onBusyChange }: { kind: UploadKind; onSent?: (file: Upload) => void; compact?: boolean; label?: string; onBusyChange?: (busy: boolean) => void }) {
  const [sending, setSending] = useState<Sending[]>([]);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const busy = useRef(0);

  const send = useCallback(async (files: File[]) => {
    // lote: todos aparecem na hora e sobem 3 por vez (a conversão de PPTX e DOCX é o passo lento)
    const stamp = Date.now();
    const batch = files.slice(0, kind === "material" ? MAX_BATCH : 1).map((file, position) => ({ file, key: `${file.name}-${file.size}-${stamp}-${position}` }));
    const extra = files.slice(batch.length).map((file, position) => ({ key: `${file.name}-${stamp}-x${position}`, name: file.name, error: `fica de fora: no máximo ${MAX_BATCH} arquivos` }));
    setSending((list) => [...list, ...batch.map(({ file, key }) => ({ key, name: file.name })), ...extra]);
    const queue = [...batch];
    const sendOne = async ({ file, key }: (typeof batch)[number]) => {
      try {
        const saved = await uploadFile(file, kind);
        setSending((list) => list.filter((item) => item.key !== key));
        onSent?.(saved);
      } catch (problem) {
        setSending((list) => list.map((item) => (item.key === key ? { ...item, error: (problem as Error).message } : item)));
      }
    };
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) await sendOne(next);
    };
    busy.current += 1;
    onBusyChange?.(true);
    try {
      // o primeiro vai sozinho: é ele que cria o espaço do aluno (o cookie). Mandados juntos, num navegador
      // novo, cada arquivo criava um espaço diferente e só um deles ficava visível
      const first = queue.shift();
      if (first) await sendOne(first);
      await Promise.all(Array.from({ length: Math.min(3, queue.length) }, worker));
    } finally {
      busy.current -= 1;
      if (!busy.current) onBusyChange?.(false);
    }
  }, [kind, onSent, onBusyChange]);

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    void send(Array.from(event.dataTransfer.files));
  };

  return (
    <div className="upload-drop-wrap">
      <label
        className={`upload-drop ${over ? "is-over" : ""} ${compact ? "is-compact" : ""}`}
        onDragOver={(event) => { event.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          multiple={kind === "material"}
          onChange={(event) => { void send(Array.from(event.target.files ?? [])); event.target.value = ""; }}
        />
        <span className="upload-drop-icon" aria-hidden="true"><Icon name={kind === "prova" ? "flag" : "book"} size={22} /></span>
        <strong>{label ?? (kind === "prova" ? "Envie a prova" : "Envie seus PDFs e slides")}</strong>
        <small>Arraste aqui ou clique{kind === "material" ? `, vários de uma vez (até ${MAX_BATCH})` : ""}. PDF, PowerPoint (.pptx) ou Word (.docx), até {MAX_MB} MB cada.</small>
      </label>
      <AnimatePresence initial={false}>
        {sending.map((item) => (
          <motion.p key={item.key} className={`upload-status ${item.error ? "is-bad" : ""}`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} role={item.error ? "alert" : "status"}>
            {item.error ? <Icon name="alert" size={15} /> : <span className="upload-spinner" aria-hidden="true" />}
            <span><b>{item.name}</b>{item.error ? ` · ${item.error}` : " · lendo e convertendo"}</span>
            {item.error && <button type="button" className="icon-button" aria-label="Dispensar" onClick={() => setSending((list) => list.filter((entry) => entry.key !== item.key))}><Icon name="close" size={14} /></button>}
          </motion.p>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Uma linha da lista de arquivos, com o botão de apagar. */
export function UploadRow({ file, onDelete, leading, selected }: { file: Upload; onDelete: (id: string) => void; leading?: ReactNode; selected?: boolean }) {
  return (
    <motion.li className={`upload-row ${selected ? "is-on" : ""}`} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }}>
      {leading}
      <span className="upload-format" data-format={file.format}>{file.format === "PowerPoint" ? "PPTX" : file.format === "Word" ? "DOCX" : "PDF"}</span>
      <span className="upload-name"><b>{file.title}</b><small>{file.pages} {file.pages === 1 ? "página" : "páginas"}</small></span>
      <button type="button" className="icon-button" aria-label={`Apagar ${file.title}`} onClick={() => onDelete(file.id)}><Icon name="close" size={15} /></button>
    </motion.li>
  );
}

/** Lista dos arquivos do aluno, que se atualiza quando ele envia ou apaga algo em qualquer tela. */
export function useUploads(enabled = true) {
  const [files, setFiles] = useState<Upload[] | null>(null);
  const [error, setError] = useState("");
  const refresh = useCallback(() => {
    listUploads().then((list) => { setFiles(list); setError(""); }).catch((problem) => setError((problem as Error).message));
  }, []);
  useEffect(() => {
    if (!enabled) return;
    refresh();
    window.addEventListener(UPLOADS_EVENT, refresh);
    return () => window.removeEventListener(UPLOADS_EVENT, refresh);
  }, [enabled, refresh]);
  const remove = useCallback(async (id: string) => {
    setFiles((list) => list?.filter((file) => file.id !== id) ?? null);
    try { await deleteUpload(id); } catch (problem) { setError((problem as Error).message); refresh(); }
  }, [refresh]);
  return { files, error, refresh, remove };
}

export function MaterialsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { files, error, remove } = useUploads(open);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!mounted) return null;
  const materials = files?.filter((file) => file.kind === "material") ?? [];
  const exams = files?.filter((file) => file.kind === "prova") ?? [];

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside className="sheet" role="dialog" aria-modal="true" aria-labelledby="materials-title" initial={{ x: "104%" }} animate={{ x: 0 }} exit={{ x: "104%" }} transition={{ type: "spring", duration: 0.5, bounce: 0.08 }}>
            <header className="sheet-head">
              <div>
                <h2 id="materials-title">Seus materiais</h2>
                <p>O Aster pesquisa, cita e monta simulados só com os arquivos que você enviar.</p>
              </div>
              <button ref={closeButton} type="button" className="icon-button" onClick={onClose} aria-label="Fechar"><Icon name="close" /></button>
            </header>
            {error && <p className="sheet-error" role="alert">{error}</p>}
            <UploadDrop kind="material" />
            <section className="sheet-section" aria-labelledby="materials-list">
              <h3 id="materials-list">Materiais de estudo{materials.length ? <small className="sheet-count"> {materials.length} de {MAX_BATCH}</small> : null}</h3>
              {files === null ? <p className="sheet-note">Carregando</p> : materials.length ? (
                <ul className="upload-list"><AnimatePresence initial={false}>{materials.map((file) => <UploadRow key={file.id} file={file} onDelete={remove} />)}</AnimatePresence></ul>
              ) : <p className="sheet-note">Nenhum ainda. Envie slides, apostilas ou resumos: as perguntas e os simulados saem deles.</p>}
            </section>
            {exams.length > 0 && (
              <section className="sheet-section" aria-labelledby="exams-list">
                <h3 id="exams-list">Provas enviadas</h3>
                <p className="sheet-note">Usadas em Simulados como modelo de formato.</p>
                <ul className="upload-list"><AnimatePresence initial={false}>{exams.map((file) => <UploadRow key={file.id} file={file} onDelete={remove} />)}</AnimatePresence></ul>
              </section>
            )}
            <p className="sheet-foot">Os arquivos ficam só para este navegador: ninguém mais vê. Arquivos parados por 30 dias são apagados. PDF escaneado (só imagem) não dá para ler.</p>
          </motion.aside>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}
