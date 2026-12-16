import { useCallback, useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useResumoMes } from '@/app/useResumoMes'
import { cartoesDo } from '@/components/resumo/Cartoes'
import { Stories } from '@/components/resumo/Stories'
import { nomeMes } from '@/dominio/datas'
import { metaDeSeries } from '@/dominio/musculos'
import { barraStatusLaranja } from '@/nativo/barraStatus'
import { compartilharResumo } from '@/resumo/imagem'

export default function ResumoMes() {
  const { mes = '' } = useParams()
  const dados = useResumoMes(mes)
  const navigate = useNavigate()
  const fechar = useCallback(
    () => (history.length > 1 ? navigate(-1) : navigate('/progresso', { replace: true })),
    [navigate],
  )
  useEffect(() => barraStatusLaranja(), [])

  if (dados === undefined) return <main className="min-h-dvh bg-primary" aria-busy="true" />
  if (dados === null) return <Navigate to="/progresso" replace />
  return <Cartoes key={mes} dados={dados} aoFechar={fechar} />
}

function Cartoes({
  dados: { resumo, perfil, itens },
  aoFechar,
}: {
  dados: NonNullable<ReturnType<typeof useResumoMes>>
  aoFechar: () => void
}) {
  const [compartilhando, setCompartilhando] = useState(false)

  async function compartilhar() {
    if (compartilhando) return
    setCompartilhando(true)
    try {
      const fim = await compartilharResumo(resumo, { nome: perfil.nomeMascote, itens })
      if (fim === 'baixado') toast.success('Imagem salva nos downloads')
    } catch {
      toast.error('Não deu para gerar a imagem. Tente de novo.')
    } finally {
      setCompartilhando(false)
    }
  }

  const dados = {
    resumo,
    capi: { nome: perfil.nomeMascote, itens },
    meta: metaDeSeries(perfil),
    compartilhando,
    aoCompartilhar: () => void compartilhar(),
    aoFechar,
  }
  return (
    <Stories
      titulo={`Resumo de ${nomeMes(resumo.inicio)}`}
      rotuloFechar="Fechar resumo"
      rotuloCartoes="Cartões do resumo"
      cartoes={cartoesDo(resumo).map((c) => ({ ...c, conteudo: c.conteudo(dados) }))}
      aoFechar={aoFechar}
    />
  )
}
