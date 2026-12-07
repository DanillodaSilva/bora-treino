import { createBrowserRouter } from 'react-router-dom'
import Hoje from '@/pages/Hoje'
import Resumo from '@/pages/Resumo'
import Sessao from '@/pages/Sessao'

export const router = createBrowserRouter([
  { path: '/', element: <Hoje /> },
  { path: '/sessao/:id', element: <Sessao /> },
  { path: '/sessao/:id/resumo', element: <Resumo /> },
])
