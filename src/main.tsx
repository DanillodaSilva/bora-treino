import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/plus-jakarta-sans'
import '@/styles/index.css'
import App from '@/app/App'
import { definirRelogio } from '@/dominio/datas'
import { VERSAO } from '@/lib/versao'
import { contaFalsaAtiva } from '@/nuvem/conta'

async function prepararDesenvolvimento() {
  if (!import.meta.env.DEV) return
  const url = new URL(location.href)
  const relogio = url.searchParams.get('agora')
  if (relogio !== null) sessionStorage.setItem('bora-relogio', relogio)
  definirRelogio(sessionStorage.getItem('bora-relogio') || null)
  const demo = url.searchParams.get('demo')
  if (demo === 'atualizacao') {
    sessionStorage.setItem('bora-atualizacao', url.searchParams.get('atualizacao') ?? 'nova')
    localStorage.removeItem('bora-ui')
  }
  const atualizacao = sessionStorage.getItem('bora-atualizacao')
  if (atualizacao) {
    const [{ atualizacaoFalsa }, { simularAtualizacao }] = await Promise.all([
      import('@/nativo/atualizacaoFalsa'),
      import('@/nativo/atualizacao'),
    ])
    simularAtualizacao(
      atualizacaoFalsa(atualizacao as Parameters<typeof atualizacaoFalsa>[0], VERSAO),
    )
  }
  if (demo) {
    const { carregarDemonstracao } = await import('@/db/demonstracao')
    await carregarDemonstracao(demo as Parameters<typeof carregarDemonstracao>[0])
    if (demo === 'fotos') await (await import('@/db/demonstracaoFotos')).demonstrarFotos()
  }
  const saude = url.searchParams.get('saude')
  if (saude) {
    const { demonstrarSaude } = await import('@/db/demonstracaoSaude')
    demonstrarSaude(saude as Parameters<typeof demonstrarSaude>[0])
  }
  if (contaFalsaAtiva()) {
    const [{ FichasFalsas }, { simularFichas }] = await Promise.all([
      import('@/nuvem/fichasFalsas'),
      import('@/nuvem/fichas'),
    ])
    simularFichas(new FichasFalsas())
  }
  const amigos = url.searchParams.get('amigos')
  if (amigos || demo === 'juntos') sessionStorage.setItem('bora-amigos', amigos ?? 'juntos')
  const cenario = sessionStorage.getItem('bora-amigos')
  if (cenario) {
    const [{ AmigosFalsos }, { simularAmigos }] = await Promise.all([
      import('@/nuvem/amigosFalsos'),
      import('@/nuvem/amigos'),
    ])
    simularAmigos(new AmigosFalsos(cenario as ConstructorParameters<typeof AmigosFalsos>[0]))
  }
  if (relogio !== null || demo) {
    url.searchParams.delete('agora')
    url.searchParams.delete('demo')
    history.replaceState(null, '', url)
  }
}

void prepararDesenvolvimento().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
