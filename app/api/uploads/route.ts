// Envio de arquivos do aluno: rota própria para o arquivo (até 25 MB) passar em streaming até a API.
import { relay } from "@/lib/proxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export function GET(request: Request) {
  return relay(request, "/api/uploads");
}

export function POST(request: Request) {
  return relay(request, `/api/uploads${new URL(request.url).search}`);
}
