import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useRetrospectiva } from '@/app/useRetrospectiva'
import { cartoesDoAno } from '@/components/resumo/CartoesDoAno'
import { FolhaCompartilharAno } from '@/components/resumo/FolhaCompartilharAno'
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
  const [compartilhando, setCompartilhando] = useState(false)
  const capi = useMemo(
    () => dados && { nome: dados.perfil.nomeMascote, itens: dados.itens, estagio: dados.estagio },
    [dados],
  )

  if (dados === undefined) return <main className="min-h-dvh bg-primary" aria-busy="true" />
  if (!dados || !capi) return <Navigate to="/progresso" replace />
  const { retro, perfil } = dados
  return (
    <>
      <Stories
        key={ano}
        titulo={`Retrospectiva de ${ano}`}
        rotuloFechar="Fechar retrospectiva"
        rotuloCartoes="Cartões da retrospectiva"
        cartoes={cartoesDoAno({
          retro,
          nome: perfil.nome.trim().split(/\s+/)[0] ?? '',
          capi,
          meta: metaDeSeries(perfil),
          aoCompartilhar: () => setCompartilhando(true),
          aoFechar: fechar,
        })}
        travado={compartilhando}
        aoFechar={fechar}
      />
      <FolhaCompartilharAno
        aberta={compartilhando}
        aoFechar={() => setCompartilhando(false)}
        retro={retro}
        capi={capi}
      />
    </>
  )
}
