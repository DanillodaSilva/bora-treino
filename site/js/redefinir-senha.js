import { avisar, cliente, mensagemDoErro, mostrarEtapa, ocupado } from './supabase.js'

const sb = cliente()
const form = document.querySelector('[data-form="senha"]')

if (!sb) {
  mostrarEtapa('expirado')
  avisar('A troca de senha pelo site está fora do ar agora. Tente mais tarde.', 'erro')
} else {
  const temLink = /access_token|type=recovery|error_description/.test(location.hash)
  let pronto = false
  sb.auth.onAuthStateChange((evento) => {
    if (evento === 'PASSWORD_RECOVERY' && !pronto) {
      pronto = true
      mostrarEtapa('form')
      form.elements.senha.focus()
    }
  })
  const { data } = await sb.auth.getSession()
  if (!pronto) {
    if (data.session && temLink) {
      pronto = true
      mostrarEtapa('form')
      form.elements.senha.focus()
    } else {
      mostrarEtapa('expirado')
    }
  }
  if (location.hash) history.replaceState(null, '', location.pathname)

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const senha = form.elements.senha.value
    const repetir = form.elements.repetir.value
    if (senha.length < 8) return avisar('Use pelo menos 8 caracteres.', 'erro')
    if (senha !== repetir) return avisar('As duas senhas não são iguais.', 'erro')
    const botao = form.querySelector('button[type="submit"]')
    ocupado(botao, true)
    const { error } = await sb.auth.updateUser({ password: senha })
    ocupado(botao, false)
    if (error) return avisar(mensagemDoErro(error), 'erro')
    form.reset()
    await sb.auth.signOut({ scope: 'local' })
    mostrarEtapa('feito', true)
    avisar('')
  })
}
