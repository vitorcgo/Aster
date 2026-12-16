// Logos servidos pelo próprio site (public/logos): não dependem de um serviço de ícones de fora.

const PROVIDER_LOGO: Record<string, string> = { gemini: "gemini", openai: "openai", nvidia: "nvidia" };

// prefixo do id do modelo (como a NVIDIA e outros catálogos nomeiam) → logo de quem fez o modelo
const MAKER_LOGO: [RegExp, string][] = [
  [/^(moonshotai|kimi)/i, "kimi"],
  [/^qwen/i, "qwen"],
  [/^(google|gemma)/i, "google"],
  [/^gemini/i, "gemini"],
  [/^minimax/i, "minimax"],
  [/^stepfun/i, "stepfun"],
  [/^(z-ai|zai|thudm|glm)/i, "zai"],
  [/^perplexity/i, "perplexity"],
  [/^deepseek/i, "deepseek"],
  [/^(meta|llama)/i, "meta"],
  [/^mistral/i, "mistral"],
  [/^(microsoft|phi)/i, "microsoft"],
  [/^(openai|gpt|o\d)/i, "openai"],
  [/^nvidia/i, "nvidia"],
];

export function providerLogo(provider: string | undefined) {
  return `/logos/${PROVIDER_LOGO[provider ?? ""] ?? "gemini"}.svg`;
}

/** O logo de quem fez o modelo (Kimi, Qwen, Nemotron...), ou o do provedor quando não se sabe. */
export function modelLogo(provider: string | undefined, model: string | undefined) {
  const id = model ?? "";
  const maker = MAKER_LOGO.find(([pattern]) => pattern.test(id));
  return maker ? `/logos/${maker[1]}.svg` : providerLogo(provider);
}
