/** Aceita só caminhos internos: evita open redirect via ?callbackUrl=https://site-malicioso */
export function safeCallback(url: string | null | undefined) {
  return url && /^\/(?![/\\])/.test(url) ? url : "/";
}
