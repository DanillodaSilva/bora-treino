export const MENSAGENS_DE_ERRO = {
  credenciais: 'E-mail ou senha incorretos.',
  emailEmUso: "Já existe uma conta com este e-mail. Entre ou use 'Esqueci a senha'.",
  senhaFraca: 'A senha precisa ter pelo menos 8 caracteres.',
  semInternet: 'Sem internet. Conecte para entrar pela primeira vez.',
  muitasTentativas: 'Muitas tentativas. Espere alguns minutos.',
  googleRecusou: 'O Google não reconheceu este app. Por enquanto, entre com e-mail.',
  semContaGoogle: 'Não achei uma conta do Google neste celular. Adicione uma e tente de novo.',
  outro: 'Não deu para entrar agora. Tente de novo.',
} as const

const POR_CODIGO: Record<string, string> = {
  invalid_credentials: MENSAGENS_DE_ERRO.credenciais,
  user_already_exists: MENSAGENS_DE_ERRO.emailEmUso,
  email_exists: MENSAGENS_DE_ERRO.emailEmUso,
  weak_password: MENSAGENS_DE_ERRO.senhaFraca,
  over_request_rate_limit: MENSAGENS_DE_ERRO.muitasTentativas,
  over_email_send_rate_limit: MENSAGENS_DE_ERRO.muitasTentativas,
}

export function foiCancelado(erro: unknown): boolean {
  const texto = erro instanceof Error ? erro.message : String(erro ?? '')
  return /cancel/i.test(texto)
}

export function mensagemDoErro(erro: unknown): string | null {
  if (foiCancelado(erro)) return null
  const e = (erro ?? {}) as { code?: unknown; name?: unknown; status?: unknown; message?: unknown }
  if (typeof e.code === 'string' && POR_CODIGO[e.code]) return POR_CODIGO[e.code]
  if (e.name === 'AuthRetryableFetchError' || e.status === 0 || erro instanceof TypeError)
    return MENSAGENS_DE_ERRO.semInternet
  if (e.status === 429) return MENSAGENS_DE_ERRO.muitasTentativas
  const texto = String(e.message ?? '')
  if (/not configured for this installed build|account reauth failed/i.test(texto))
    return MENSAGENS_DE_ERRO.googleRecusou
  if (/no credentials? available/i.test(texto)) return MENSAGENS_DE_ERRO.semContaGoogle
  return MENSAGENS_DE_ERRO.outro
}

export function detalheDoErro(erro: unknown): string | undefined {
  const texto = String((erro as { message?: unknown } | null)?.message ?? '').trim()
  return texto ? `Detalhe: ${texto.slice(0, 140)}` : undefined
}
