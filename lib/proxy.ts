/**
 * Repasse de rotas do site para a API do Aster. Leva junto o IP de quem pediu (para os limites valerem por aluno)
 * e o cookie do espaço do aluno (para os arquivos que ele enviou entrarem na consulta).
 */
const apiOrigin = process.env.ASTER_API_ORIGIN || "http://127.0.0.1:8000";

export const OFFLINE = { detail: { code: "api_offline", message: "A API do Aster não está rodando. Abra o iniciar.bat ou rode o uvicorn (veja o README)." } };

export function forwardHeaders(request: Request, extra: Record<string, string> = {}) {
  const headers: Record<string, string> = { "X-Forwarded-For": request.headers.get("x-forwarded-for") ?? "127.0.0.1", ...extra };
  for (const name of ["cookie", "origin", "x-forwarded-proto", "x-aster-upload", "x-arquivo-nome"]) {
    const value = request.headers.get(name);
    if (value) headers[name] = value;
  }
  // a API confere se o pedido veio do próprio site comparando a origem com este endereço
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (host) headers["X-Forwarded-Host"] = host;
  return headers;
}

/** Repassa um POST com JSON e devolve o streaming SSE da API, sem guardar nada no meio. */
export async function streamFromApi(request: Request, path: string) {
  let upstream: Response;
  try {
    upstream = await fetch(`${apiOrigin}${path}`, {
      method: "POST",
      headers: forwardHeaders(request, { "Content-Type": "application/json" }),
      body: await request.text(),
      signal: request.signal,
      cache: "no-store",
    });
  } catch {
    return Response.json(OFFLINE, { status: 502 });
  }
  if (!upstream.ok || !upstream.body) {
    return new Response(await upstream.text(), { status: upstream.status, headers: { "Content-Type": upstream.headers.get("Content-Type") ?? "application/json" } });
  }
  return new Response(upstream.body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

/** Repassa um pedido comum (o envio de arquivo inclusive, sem limite de tamanho do Next no meio). */
export async function relay(request: Request, path: string) {
  let upstream: Response;
  try {
    const hasBody = !["GET", "HEAD"].includes(request.method);
    upstream = await fetch(`${apiOrigin}${path}`, {
      method: request.method,
      headers: forwardHeaders(request, hasBody ? { "Content-Type": request.headers.get("content-type") ?? "application/octet-stream" } : {}),
      body: hasBody ? request.body : undefined,
      // corpo em streaming: o arquivo passa direto, sem ser lido inteiro na memória
      ...(hasBody ? { duplex: "half" } : {}),
      signal: request.signal,
      cache: "no-store",
    } as RequestInit);
  } catch {
    return Response.json(OFFLINE, { status: 502 });
  }
  const headers = new Headers({ "Content-Type": upstream.headers.get("Content-Type") ?? "application/json", "Cache-Control": "no-store" });
  const cookie = upstream.headers.get("set-cookie");
  if (cookie) headers.set("Set-Cookie", cookie);
  return new Response(await upstream.arrayBuffer(), { status: upstream.status, headers });
}
