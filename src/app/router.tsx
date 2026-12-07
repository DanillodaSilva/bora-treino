import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router-dom'
import { usePerfil } from '@/db/consultas'
import { useVoltarAndroid } from '@/nativo/voltar'
import Abertura from '@/pages/Abertura'
import Calendario from '@/pages/Calendario'
import Corpo from '@/pages/Corpo'
import Exercicio from '@/pages/Exercicio'
import Ficha from '@/pages/Ficha'
import FichaEditar from '@/pages/FichaEditar'
import Hoje from '@/pages/Hoje'
import Importar from '@/pages/Importar'
import Perfil from '@/pages/Perfil'
import Progresso from '@/pages/Progresso'
import RevisaoImportacao from '@/pages/RevisaoImportacao'
import ResumoSessao from '@/pages/ResumoSessao'
import Sessao from '@/pages/Sessao'
import { Layout, Pilha } from './Layout'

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
          { path: '/calendario', element: <Calendario /> },
          { path: '/progresso', element: <Progresso /> },
          { path: '/perfil', element: <Perfil /> },
        ],
      },
      {
        element: <Pilha />,
        children: [
          { path: '/abertura', element: <Abertura /> },
          { path: '/sessao/:id', element: <Sessao /> },
          { path: '/sessao/:id/resumo', element: <ResumoSessao /> },
          { path: '/ficha', element: <Ficha /> },
          { path: '/ficha/editar', element: <FichaEditar /> },
          { path: '/importar', element: <Importar /> },
          { path: '/importar/revisao', element: <RevisaoImportacao /> },
          { path: '/progresso/exercicio/:chave', element: <Exercicio /> },
          { path: '/corpo', element: <Corpo /> },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
