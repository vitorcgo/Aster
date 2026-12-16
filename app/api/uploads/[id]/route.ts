// Apagar um arquivo do aluno: rota própria para levar o cookie e o endereço do site até a API.
import { relay } from "@/lib/proxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return relay(request, `/api/uploads/${encodeURIComponent(id)}`);
}
