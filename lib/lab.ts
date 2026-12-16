import type { RunEvent } from "./aster";
import { apiError, apiFetch } from "./errors";

export type StageId = "ingestao" | "pln" | "busca" | "embeddings" | "reranker" | "agente" | "streaming" | "avaliacao";

export type Stage = {
  id: StageId;
  title: string;
  question: string;
};

/** O caminho de uma pergunta dentro do Aster, etapa por etapa, sempre com os arquivos que o aluno enviou. */
export const STAGES: Stage[] = [
  { id: "ingestao", title: "Ingestão e chunking", question: "Como os seus arquivos viram trechos pesquisáveis?" },
  { id: "pln", title: "PLN da pergunta", question: "O que o Aster faz com o texto que você digita?" },
  { id: "busca", title: "Busca e ranking", question: "Como ele escolhe os trechos candidatos?" },
  { id: "embeddings", title: "Embeddings", question: "E se a busca fosse pelo significado?" },
  { id: "reranker", title: "Rede neural reranker", question: "Uma rede neural pode reordenar melhor os resultados?" },
  { id: "agente", title: "Agente e ferramentas", question: "Quem decide o que pesquisar?" },
  { id: "streaming", title: "Streaming com SSE", question: "Como a resposta chega aos poucos na tela?" },
  { id: "avaliacao", title: "Avaliação", question: "A busca do Aster é boa nos seus arquivos? Como medir?" },
];

const QUESTION_KEY = "aster:last-question";
const RUN_KEY = "aster:last-run";

export function rememberRun(question: string, events: RunEvent[]) {
  try {
    sessionStorage.setItem(QUESTION_KEY, question);
    sessionStorage.setItem(RUN_KEY, JSON.stringify({ question, events }));
  } catch {
    // armazenamento indisponível: o Laboratório roda a pergunta de novo se precisar
  }
}

/** A última pergunta feita em Estudar (com a consulta guardada junto); vazio se não houver. */
export function recallQuestion(): string {
  try {
    // só vale a pergunta que veio com a consulta guardada junto; sozinha, pode ser de uma versão antiga
    const run = recallRun();
    const question = sessionStorage.getItem(QUESTION_KEY);
    return question && run?.question === question && run.events.some((event) => event.type === "search_results") ? question : "";
  } catch {
    return "";
  }
}

export function recallRun(): { question: string; events: RunEvent[] } | null {
  try {
    const raw = sessionStorage.getItem(RUN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function labGet<T>(path: string): Promise<T> {
  const response = await apiFetch(path);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = (data as { detail?: unknown }).detail;
    if (response.status === 404 && (!detail || (typeof detail === "object" && (detail as { code?: string }).code === "route_not_found"))) throw new Error("A API em execução não tem as rotas do Laboratório. Reinicie o servidor da API com o código atual.");
    throw apiError(response.status, data);
  }
  return data as T;
}

export async function labPost<T>(path: string, body: unknown): Promise<T> {
  const response = await apiFetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = (data as { detail?: unknown }).detail;
    throw apiError(response.status, data);
  }
  return data as T;
}

export type Candidate = {
  id: string;
  document_id: string;
  page: number;
  quote: string;
  title: string;
  heading: string;
  score: number;
  content_terms: string[];
  heading_terms: string[];
  coverage: number;
  length: number;
};

export type SearchResult = { terms: string[]; matched: number; total: number; candidates: Candidate[] };


/** Cada etapa em linguagem simples: o nome, uma frase curta, uma comparação e o roteiro do que apontar na tela. */
export type Talk = { plain: string; say: string; like: string; point: string[] };

export const TALK: Record<StageId, Talk> = {
  ingestao: {
    plain: "Ler os seus arquivos",
    say: "O Aster lê os PDFs, slides e textos que você enviou e corta tudo em pedacinhos. Cada pedacinho guarda de onde veio.",
    like: "É como recortar o livro em fichas de estudo e anotar no verso de onde cada uma saiu.",
    point: ["Os números do acervo: quantos arquivos, páginas e trechos", "O caminho de cada formato: o PowerPoint e o Word viram PDF e depois trechos", "O texto cru de uma página e os trechos que saíram dela", "O id de cada trecho: é ele que vira a citação na resposta"],
  },
  pln: {
    plain: "Entender a pergunta",
    say: "O Aster joga fora as palavras que não dizem o assunto e fica só com as palavras-chave.",
    like: "É como grifar só as palavras-chave do enunciado de uma prova.",
    point: ["A pergunta original e o que sobra depois de cada passo", "As palavras riscadas, que são descartadas", "O que sobra no fim: é isso que vai para a busca"],
  },
  busca: {
    plain: "Procurar nos materiais",
    say: "Cada pedacinho dos seus arquivos ganha uma nota: quanto mais palavras-chave ele tem, mais alto fica.",
    like: "É como olhar o índice do livro antes de folhear página por página.",
    point: ["A lista de candidatos, em ordem de nota", "As palavras que bateram em cada trecho", "O limite: se você usar um sinônimo que não está no material, essa busca não acha"],
  },
  embeddings: {
    plain: "Buscar pelo sentido",
    say: "Aqui a busca é pelo sentido, não pela palavra: frases que querem dizer a mesma coisa ficam perto.",
    like: "É como um mapa: “gato” e “cachorro” moram no mesmo bairro, e “carro” mora longe.",
    point: ["O mapa com a pergunta e os trechos como pontos", "Os pontos mais perto da pergunta são os mais parecidos", "A comparação com a ordem da busca por palavras"],
  },
  reranker: {
    plain: "Uma rede neural reordena",
    say: "Uma rede neural pequena aprende, aqui no navegador, a colocar o trecho certo em primeiro lugar.",
    like: "É como um aluno fazendo lista de exercícios: erra, confere o gabarito, ajusta e vai errando menos.",
    point: ["Os neurônios e as ligações mudando durante o treino", "O erro da rede caindo a cada rodada", "O teste com perguntas novas, que é o número honesto"],
  },
  agente: {
    plain: "A IA decide os passos",
    say: "A IA recebe regras e ferramentas, e decide sozinha quando buscar, quando ler e quando responder.",
    like: "É como um estagiário com um manual e acesso à biblioteca: ele escolhe o que consultar, mas precisa mostrar de onde tirou.",
    point: ["O texto de regras, colorido por tipo de instrução", "As ferramentas que ele pode chamar", "O ciclo pensar, agir e observar numa pergunta de verdade"],
  },
  streaming: {
    plain: "A resposta chega ao vivo",
    say: "O servidor manda cada passo assim que ele acontece, em vez de esperar tudo terminar.",
    like: "É como acompanhar um pedido no aplicativo de entrega: saiu, está a caminho, chegou.",
    point: ["Os eventos chegando um a um, com o tempo de cada", "O formato de um evento", "Rodar a pergunta e ver a lista crescer"],
  },
  avaliacao: {
    plain: "Medir se funciona",
    say: "O Aster tira perguntas das suas próprias páginas, sabendo de onde cada uma saiu, e confere quantas a busca acerta.",
    like: "É uma prova para o próprio sistema, com nota no final.",
    point: ["Os três anéis: de primeira, entre as 3 e entre as 6", "O placar: cada quadradinho é uma pergunta", "Clicar num quadradinho que errou e mostrar qual era a página certa"],
  },
};
