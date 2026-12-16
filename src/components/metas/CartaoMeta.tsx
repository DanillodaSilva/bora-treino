import { Pencil, Target, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { marcarMetaApagada } from '@/db/evolucao'
import { dataCompleta, dataCurta } from '@/dominio/datas'
import { academiaDaLinha, linhaDaMeta } from '@/dominio/linhaDeCarga'
import {
  MAX_METAS,
  metasAtivas,
  metasBatidas,
  textoDaMeta,
  textoDoAlvo,
  type HistoricoDaMeta,
  type SituacaoDaMeta,
} from '@/dominio/metas'
import type { DataISO, MetaCarga, Perfil, TipoMeta } from '@/tipos'
import { FolhaDefinirMeta } from './FolhaDefinirMeta'
import { ResumoMeta } from './ResumoMeta'

interface Props {
  exercicio: { chave: string; nome: string; linha: string }
  perfil: Perfil | null | undefined
  situacao: SituacaoDaMeta | null
  tipo: TipoMeta
  historico: HistoricoDaMeta
  hoje: DataISO
  incrementoKg: number
  ajusteKg: number
  abrirJa?: boolean
}

export function CartaoMeta({ exercicio, perfil, situacao, abrirJa = false, ...resto }: Props) {
  const metas = perfil?.metasCarga
  const academia = academiaDaLinha(perfil, exercicio.linha)
  const daqui = (m: MetaCarga) => linhaDaMeta(perfil, m) === exercicio.linha
  const [aberta, setAberta] = useState(abrirJa)
  const ativas = metasAtivas(metas)
  const meta = ativas.find(daqui) ?? null
  const batida = metasBatidas(metas).find(daqui)
  const cheio = !meta && ativas.length >= MAX_METAS

  async function apagar(id: string) {
    await marcarMetaApagada(id, true)
    toast('Meta apagada', {
      duration: 5000,
      action: { label: 'Desfazer', onClick: () => void marcarMetaApagada(id, false) },
    })
  }

  return (
    <section className="cartao flex flex-col gap-3 p-4" aria-labelledby="titulo-meta">
      <div className="flex items-center gap-2">
        <Target className="size-5 shrink-0 text-accent-text" aria-hidden />
        <h2 id="titulo-meta" className="text-heading">
          Meta
        </h2>
        {academia && (
          <span className="min-w-0 truncate text-label text-muted-foreground">{academia.nome}</span>
        )}
        {meta && (
          <div className="-my-2 -mr-2 ml-auto flex">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Mudar a meta"
              onClick={() => setAberta(true)}
            >
              <Pencil aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Apagar a meta"
              onClick={() => void apagar(meta.id)}
            >
              <Trash2 aria-hidden />
            </Button>
          </div>
        )}
      </div>

      {meta && situacao ? (
        <>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="tabular text-title">{textoDaMeta(meta)}</span>
            {meta.ate && (
              <span className="tabular text-label text-muted-foreground">
                até {dataCompleta(meta.ate)}
              </span>
            )}
          </p>
          <ResumoMeta situacao={situacao} rotulo={`Meta de ${textoDoAlvo(meta)}`} />
          {situacao.previsao && (
            <p className="-mt-2 text-micro text-muted-foreground">
              É uma estimativa pelos seus últimos treinos.
            </p>
          )}
        </>
      ) : (
        <>
          <p className="text-body text-muted-foreground">
            {cheio
              ? `Você já tem ${MAX_METAS} metas. Bata ou apague uma para criar outra.`
              : batida
                ? `Meta batida em ${dataCurta(batida.batidaEm!)}: ${textoDoAlvo(batida)}.`
                : 'Defina uma meta para este exercício'}
          </p>
          {!cheio && (
            <Button variant="secondary" onClick={() => setAberta(true)}>
              {batida ? 'Nova meta' : 'Definir meta'}
            </Button>
          )}
        </>
      )}

      <FolhaDefinirMeta
        {...resto}
        aberta={aberta && !cheio}
        aoFechar={() => setAberta(false)}
        exercicio={exercicio}
        academiaId={academia?.id ?? null}
        meta={meta}
      />
    </section>
  )
}
