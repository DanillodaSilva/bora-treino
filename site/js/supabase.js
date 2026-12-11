import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm'

export function cliente() {
  const c = window.BORA_CONFIG
  if (!c || !c.url || !c.chave) return null
  return createClient(c.url, c.chave, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'bora-site',
    },
  })
}

export function mensagemDoErro(erro) {
  const msg = String((erro && erro.message) || '')
  if (/invalid login credentials/i.test(msg)) return 'E-mail ou senha incorretos.'
  if (/email not confirmed/i.test(msg)) return 'Este e-mail ainda não foi confirmado.'
  if (/same.*password|different from the old/i.test(msg))
    return 'A senha nova precisa ser diferente da antiga.'
  if (/weak|at least/i.test(msg)) return 'Use uma senha mais forte, com pelo menos 8 caracteres.'
  if (/rate limit|too many/i.test(msg)) return 'Muitas tentativas. Espere um pouco e tente de novo.'
  if (/fetch|network/i.test(msg)) return 'Sem internet. Confira a conexão e tente de novo.'
  return 'Não deu certo. Tente de novo em instantes.'
}

export function mostrarEtapa(nome, focar = false) {
  for (const el of document.querySelectorAll('[data-etapa]')) el.hidden = el.dataset.etapa !== nome
  if (!focar) return
  const titulo = document.querySelector(`[data-etapa="${nome}"] h2`)
  if (titulo) {
    titulo.tabIndex = -1
    titulo.focus()
  }
}

export function avisar(texto, tom) {
  const el = document.querySelector('[data-status]')
  el.textContent = texto || ''
  if (tom) el.dataset.tom = tom
  else delete el.dataset.tom
}

export function ocupado(botao, sim) {
  botao.disabled = sim
  botao.setAttribute('aria-busy', String(sim))
}
