import type { ComponentType } from 'react'
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useEstadoSync, usePerfil } from '@/db/consultas'
import { useVoltarAndroid } from '@/nativo/voltar'
import { contaFalsaAtiva, useConta } from '@/nuvem/conta'
import { nuvemConfigurada } from '@/nuvem/supabase'
import { Carregando, ConfiguracaoAusente } from '@/pages/entrada/Carregando'
import Hoje from '@/pages/Hoje'
import Sessao from '@/pages/Sessao'
import { Layout, Pilha } from './Layout'

type Modulo = { default: ComponentType }

function pagina(carregar: () => Promise<Modulo>) {
  return () => carregar().then((m) => ({ Component: m.default }))
}

const ROTAS_LIVRES = ['/entrar', '/entrar/email', '/criar-conta', '/esqueci-senha']

function ExigeConta() {
  useVoltarAndroid()
  const conta = useConta()
  const perfil = usePerfil()
  const sync = useEstadoSync()
  const { pathname } = useLocation()
  const livre = ROTAS_LIVRES.includes(pathname)
  if (import.meta.env.DEV && !nuvemConfigurada && !contaFalsaAtiva()) return <ConfiguracaoAusente />
  if (conta.estado === 'carregando' || perfil === undefined || sync === undefined)
    return <Carregando />
  if (conta.estado === 'fora') return livre ? <Outlet /> : <Navigate to="/entrar" replace />
  if (livre) return <Navigate to="/" replace />
  if (pathname === '/primeiro-acesso') return <Outlet />
  if (sync?.uid !== conta.usuario.uid && !contaFalsaAtiva())
    return <Navigate to="/primeiro-acesso" replace />
  if (perfil === null && pathname !== '/abertura') return <Navigate to="/abertura" replace />
  if (perfil !== null && pathname === '/abertura') return <Navigate to="/" replace />
  return <Outlet />
}

export const router = createBrowserRouter([
  {
    element: <ExigeConta />,
    children: [
      {
        element: <Layout />,
        children: [
          { path: '/', element: <Hoje /> },
          { path: '/calendario', lazy: pagina(() => import('@/pages/Calendario')) },
          { path: '/progresso', lazy: pagina(() => import('@/pages/Progresso')) },
          { path: '/amigos', lazy: pagina(() => import('@/pages/Amigos')) },
          { path: '/perfil', lazy: pagina(() => import('@/pages/Perfil')) },
        ],
      },
      {
        element: <Pilha />,
        children: [
          { path: '/abertura', lazy: pagina(() => import('@/pages/Abertura')) },
          { path: '/entrar', lazy: pagina(() => import('@/pages/entrada/Entrar')) },
          { path: '/entrar/email', lazy: pagina(() => import('@/pages/entrada/EntrarEmail')) },
          { path: '/criar-conta', lazy: pagina(() => import('@/pages/entrada/CriarConta')) },
          { path: '/esqueci-senha', lazy: pagina(() => import('@/pages/entrada/EsqueciSenha')) },
          {
            path: '/primeiro-acesso',
            lazy: pagina(() => import('@/pages/entrada/PrimeiroAcesso')),
          },
          { path: '/sessao/:id', element: <Sessao /> },
          { path: '/sessao/:id/resumo', lazy: pagina(() => import('@/pages/ResumoSessao')) },
          { path: '/sessao/:id/editar', lazy: pagina(() => import('@/pages/CorrigirSessao')) },
          { path: '/ficha', lazy: pagina(() => import('@/pages/Ficha')) },
          { path: '/ficha/editar', lazy: pagina(() => import('@/pages/FichaEditar')) },
          { path: '/fichas-prontas', lazy: pagina(() => import('@/pages/FichasProntas')) },
          { path: '/importar', lazy: pagina(() => import('@/pages/Importar')) },
          { path: '/importar/codigo', lazy: pagina(() => import('@/pages/FichaPorCodigo')) },
          { path: '/importar/revisao', lazy: pagina(() => import('@/pages/RevisaoImportacao')) },
          { path: '/progresso/exercicio/:chave', lazy: pagina(() => import('@/pages/Exercicio')) },
          {
            path: '/retrospectiva/:ano',
            lazy: pagina(() => import('@/pages/Retrospectiva')),
          },
          { path: '/resumo/:mes', lazy: pagina(() => import('@/pages/ResumoMes')) },
          { path: '/relatorio', lazy: pagina(() => import('@/pages/Relatorio')) },
          { path: '/corpo', lazy: pagina(() => import('@/pages/Corpo')) },
          { path: '/corpo/fotos', lazy: pagina(() => import('@/pages/Fotos')) },
          {
            path: '/corpo/fotos/comparar',
            lazy: pagina(() => import('@/pages/CompararFotos')),
          },
          { path: '/amigos/:uid', lazy: pagina(() => import('@/pages/Amigo')) },
          { path: '/loja', lazy: pagina(() => import('@/pages/Loja')) },
          { path: '/medalhas', lazy: pagina(() => import('@/pages/Medalhas')) },
          { path: '/excluir-conta', lazy: pagina(() => import('@/pages/ExcluirConta')) },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
