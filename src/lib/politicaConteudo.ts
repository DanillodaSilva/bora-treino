export function politicaConteudo(urlNuvem?: string): string {
  const nuvem = urlNuvem ? ` ${new URL(urlNuvem).origin}` : ''
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.googleusercontent.com",
    "font-src 'self'",
    "worker-src 'self' blob:",
    `connect-src 'self'${nuvem}`,
  ].join('; ')
}
