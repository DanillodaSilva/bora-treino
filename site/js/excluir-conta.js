import { avisar, cliente, mensagemDoErro, mostrarEtapa, ocupado } from './supabase.js'

const sb = cliente()
const formEntrar = document.querySelector('[data-form="entrar"]')
const formExcluir = document.querySelector('[data-form="excluir"]')
const botaoExcluir = formExcluir.querySelector('button[type="submit"]')
const campoConfirmar = formExcluir.elements.confirmacao

function prontoParaExcluir(email) {
  document.querySelector('[data-email]').textContent = email || 'sua conta'
  mostrarEtapa('confirmar')
  avisar('')
  campoConfirmar.focus()
}

if (!sb) {
  avisar(
    'A exclusão pelo site está fora do ar agora. Exclua pelo app, em Perfil → Excluir conta.',
    'erro',
  )
  for (const b of document.querySelectorAll('button')) b.disabled = true
} else {
  const { data } = await sb.auth.getSession()
  if (data.session) prontoParaExcluir(data.session.user.email)

  document.querySelector('[data-google]').addEventListener('click', async (e) => {
    const botao = e.currentTarget
    ocupado(botao, true)
    const volta = location.origin + location.pathname
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: volta },
    })
    if (error) {
      ocupado(botao, false)
      avisar(mensagemDoErro(error), 'erro')
    }
  })

  formEntrar.addEventListener('submit', async (e) => {
    e.preventDefault()
    const email = formEntrar.elements.email.value.trim()
    const senha = formEntrar.elements.senha.value
    if (!email || !senha) return avisar('Preencha o e-mail e a senha.', 'erro')
    const botao = formEntrar.querySelector('button[type="submit"]')
    ocupado(botao, true)
    const { data: r, error } = await sb.auth.signInWithPassword({ email, password: senha })
    ocupado(botao, false)
    if (error) return avisar(mensagemDoErro(error), 'erro')
    formEntrar.reset()
    prontoParaExcluir(r.user.email)
  })

  campoConfirmar.addEventListener('input', () => {
    botaoExcluir.disabled = campoConfirmar.value.trim().toUpperCase() !== 'EXCLUIR'
  })

  formExcluir.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (campoConfirmar.value.trim().toUpperCase() !== 'EXCLUIR') return
    ocupado(botaoExcluir, true)
    avisar('Excluindo…')
    const { error } = await sb.rpc('excluir_conta')
    if (error) {
      ocupado(botaoExcluir, false)
      return avisar(mensagemDoErro(error), 'erro')
    }
    await sb.auth.signOut({ scope: 'local' })
    mostrarEtapa('feito', true)
    avisar('')
  })

  formExcluir.querySelector('[data-sair]').addEventListener('click', async () => {
    await sb.auth.signOut({ scope: 'local' })
    formExcluir.reset()
    botaoExcluir.disabled = true
    mostrarEtapa('entrar')
    avisar('')
  })
}
