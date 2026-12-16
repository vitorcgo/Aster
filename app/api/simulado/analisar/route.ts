// Repasse do streaming da API. O rewrite do Next em modo dev derruba conexões SSE longas;
// uma rota própria entrega os bytes assim que a API os envia (e leva o cookie dos arquivos do aluno).
import { streamFromApi } from "@/lib/proxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export function POST(request: Request) {
  return streamFromApi(request, "/api/simulado/analisar");
}
