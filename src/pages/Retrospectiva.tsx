import { useCallback, useEffect } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useRetrospectiva } from '@/app/useRetrospectiva'
import { cartoesDoAno } from '@/components/resumo/CartoesDoAno'
import { Stories } from '@/components/resumo/Stories'
import { metaDeSeries } from '@/dominio/musculos'
import { barraStatusLaranja } from '@/nativo/barraStatus'

export default function Retrospectiva() {
  const { ano = '' } = useParams()
  const dados = useRetrospectiva(Number(ano))
  const navigate = useNavigate()
  const fechar = useCallback(
    () => (history.length > 1 ? navigate(-1) : navigate('/progresso', { replace: true })),
    [navigate],
  )
  useEffect(() => barraStatusLaranja(), [])

  if (dados === undefined) return <main className="min-h-dvh bg-primary" aria-busy="true" />
  if (dados === null) return <Navigate to="/progresso" replace />
  const { retro, perfil, itens, estagio } = dados
  return (
    <Stories
      key={ano}
      titulo={`Retrospectiva de ${ano}`}
      rotuloFechar="Fechar retrospectiva"
      rotuloCartoes="Cartões da retrospectiva"
      cartoes={cartoesDoAno({
        retro,
        nome: perfil.nome.trim().split(/\s+/)[0] ?? '',
        capi: { nome: perfil.nomeMascote, itens, estagio },
        meta: metaDeSeries(perfil),
        aoFechar: fechar,
      })}
      aoFechar={fechar}
    />
  )
}
