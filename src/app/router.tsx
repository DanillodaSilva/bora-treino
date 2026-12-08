import type { ComponentType } from 'react'
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router-dom'
import { usePerfil } from '@/db/consultas'
import { useVoltarAndroid } from '@/nativo/voltar'
import Hoje from '@/pages/Hoje'
import Sessao from '@/pages/Sessao'
import { Layout, Pilha } from './Layout'

type Modulo = { default: ComponentType }

function pagina(carregar: () => Promise<Modulo>) {
  return () => carregar().then((m) => ({ Component: m.default }))
}

function ExigePerfil() {
  useVoltarAndroid()
  const perfil = usePerfil()
  const { pathname } = useLocation()
  if (perfil === undefined) return <main className="min-h-dvh bg-background" aria-busy="true" />
  if (perfil === null && pathname !== '/abertura') return <Navigate to="/abertura" replace />
  if (perfil !== null && pathname === '/abertura') return <Navigate to="/" replace />
  return <Outlet />
}

export const router = createBrowserRouter([
  {
    element: <ExigePerfil />,
    children: [
      {
        element: <Layout />,
        children: [
          { path: '/', element: <Hoje /> },
          { path: '/calendario', lazy: pagina(() => import('@/pages/Calendario')) },
          { path: '/progresso', lazy: pagina(() => import('@/pages/Progresso')) },
          { path: '/perfil', lazy: pagina(() => import('@/pages/Perfil')) },
        ],
      },
      {
        element: <Pilha />,
        children: [
          { path: '/abertura', lazy: pagina(() => import('@/pages/Abertura')) },
          { path: '/sessao/:id', element: <Sessao /> },
          { path: '/sessao/:id/resumo', lazy: pagina(() => import('@/pages/ResumoSessao')) },
          { path: '/ficha', lazy: pagina(() => import('@/pages/Ficha')) },
          { path: '/ficha/editar', lazy: pagina(() => import('@/pages/FichaEditar')) },
          { path: '/importar', lazy: pagina(() => import('@/pages/Importar')) },
          { path: '/importar/revisao', lazy: pagina(() => import('@/pages/RevisaoImportacao')) },
          { path: '/progresso/exercicio/:chave', lazy: pagina(() => import('@/pages/Exercicio')) },
          { path: '/corpo', lazy: pagina(() => import('@/pages/Corpo')) },
          { path: '/loja', lazy: pagina(() => import('@/pages/Loja')) },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
