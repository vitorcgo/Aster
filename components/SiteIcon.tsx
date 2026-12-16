"use client";

import { faviconUrl } from "@/lib/aster";

/** Ícone de um site citado. Se o serviço de ícones não responder, fica um globo no lugar de um quadrado vazio. */
export function SiteIcon({ domain, size }: { domain: string | undefined; size: number }) {
  return (
    <img
      src={faviconUrl(domain)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={(event) => { if (!event.currentTarget.src.endsWith("/logos/web.svg")) event.currentTarget.src = "/logos/web.svg"; }}
    />
  );
}
