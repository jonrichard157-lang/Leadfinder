/**
 * Só aceita caminhos internos ("/app/..."). Bloqueia URLs absolutas, "//dominio",
 * "/\dominio" e esquemas como "javascript:", que levariam o usuário para fora do site.
 */
export function safeRedirectPath(value: string | null | undefined, fallback = '/app'): string {
  if (!value) return fallback
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback
  // Caracteres de controle/espaços podem ser normalizados pelo navegador para "//".
  if (/[\u0000-\u001f\s\\]/.test(value)) return fallback
  return value
}
