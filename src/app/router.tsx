import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router-dom'
import { usePerfil } from '@/db/consultas'
import Abertura from '@/pages/Abertura'
import Hoje from '@/pages/Hoje'
import Resumo from '@/pages/Resumo'
import Sessao from '@/pages/Sessao'

function ExigePerfil() {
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
      { path: '/abertura', element: <Abertura /> },
      { path: '/', element: <Hoje /> },
      { path: '/sessao/:id', element: <Sessao /> },
      { path: '/sessao/:id/resumo', element: <Resumo /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
