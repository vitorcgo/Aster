/**
 * Arquivos que o aluno envia: materiais de estudo (entram no acervo dele) e provas (modelo para os simulados).
 * Ficam num espaço só deste navegador, identificado por um cookie que a API cria no primeiro envio.
 */
import { apiFetch, readJson } from "./errors";

export type UploadKind = "material" | "prova";
export type Upload = { id: string; title: string; kind: UploadKind; format: string; pages: number; created: number; converted: string };

export const UPLOADS_EVENT = "aster:uploads-changed";
/** Pede à barra do topo para abrir o painel "Seus materiais" (de qualquer tela). */
export const OPEN_MATERIALS_EVENT = "aster:abrir-materiais";
export const ACCEPT = ".pdf,.pptx,.docx,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const MAX_MB = 25;
/** Materiais por aluno (igual ao MAX_FILES da API): dá para enviar todos de uma vez. */
export const MAX_BATCH = 15;

const TITLES_KEY = "aster:arquivos";

export async function listUploads(): Promise<Upload[]> {
  const { files } = await readJson<{ files: Upload[] }>(await apiFetch("/api/uploads", { cache: "no-store" }));
  rememberTitles(files);
  return files;
}

export async function uploadFile(file: File, kind: UploadKind): Promise<Upload> {
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`O arquivo passou de ${MAX_MB} MB.`);
  if (!/\.(pdf|pptx|docx)$/i.test(file.name)) throw new Error(/\.(ppt|doc)$/i.test(file.name) ? "Formato antigo. Salve como .pptx ou .docx e envie de novo." : "Envie um PDF, um PowerPoint (.pptx) ou um Word (.docx).");
  const response = await apiFetch(`/api/uploads?tipo=${kind}`, {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream", "X-Aster-Upload": "1", "X-Arquivo-Nome": encodeURIComponent(file.name) },
    body: file,
  });
  const { file: saved } = await readJson<{ file: Upload }>(response);
  rememberTitles([saved]);
  window.dispatchEvent(new CustomEvent(UPLOADS_EVENT));
  return saved;
}

export async function deleteUpload(id: string) {
  const response = await apiFetch(`/api/uploads/${encodeURIComponent(id)}`, { method: "DELETE", headers: { "X-Aster-Upload": "1" } });
  if (response.status !== 404) await readJson(response);
  window.dispatchEvent(new CustomEvent(UPLOADS_EVENT));
}

/** Nomes dos arquivos do aluno, para as citações mostrarem "Resumo de História, p. 3" em vez do id. */
let titles: Record<string, string> | null = null;

function loadTitles() {
  if (titles) return titles;
  try {
    titles = JSON.parse(localStorage.getItem(TITLES_KEY) ?? "{}") ?? {};
  } catch {
    titles = {};
  }
  return titles!;
}

export function rememberTitles(files: { id: string; title: string }[]) {
  const current = loadTitles();
  for (const file of files) if (file.id.startsWith("up-")) current[file.id] = file.title;
  try { localStorage.setItem(TITLES_KEY, JSON.stringify(current)); } catch { /* sem armazenamento, vale só nesta aba */ }
}

export function uploadTitle(id: string) {
  if (typeof window === "undefined") return null;
  return loadTitles()[id] ?? null;
}
