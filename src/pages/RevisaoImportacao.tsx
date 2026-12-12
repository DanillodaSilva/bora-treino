import { AlertTriangle, CheckCircle2, ChevronDown, Moon, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Confirmar } from '@/components/shared/Confirmar'
import { EditorFicha } from '@/components/shared/EditorFicha'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useFichaAtiva } from '@/db/consultas'
import { salvarFichaCompleta } from '@/db/repositorios'
import { hojeISO } from '@/dominio/datas'
import {
  avisosDoRascunho,
  diasDeDescanso,
  rotuloOrigem,
  virarExercicio,
} from '@/importacao/revisao'
import {
  esquemaRascunho,
  fichaDoRascunho,
  rascunhoDeFonte,
  type Confianca,
  type Leitura,
  type RascunhoFicha,
} from '@/importacao/tipos'
import { cn } from '@/lib/utils'

const NOMES_CONFIANCA: Record<Confianca, string> = {
  alta: 'Confiança alta',
  media: 'Confiança média',
  baixa: 'Confiança baixa',
}

export default function RevisaoImportacao() {
  const leitura = (useLocation().state as { leitura?: Leitura } | null)?.leitura
  const completa = useFichaAtiva()
  if (!leitura) return <Navigate to="/importar" replace />
  if (completa === undefined) return <main className="min-h-dvh bg-background" aria-busy="true" />
  return <Revisao leitura={leitura} temFichaAtiva={completa !== null} />
}

export function Revisao({ leitura, temFichaAtiva }: { leitura: Leitura; temFichaAtiva: boolean }) {
  const navigate = useNavigate()
  const [rascunho, setRascunho] = useState<RascunhoFicha>(() =>
    rascunhoDeFonte(leitura.fonte, hojeISO()),
  )
  const [linhas, setLinhas] = useState(leitura.naoReconhecidas)
  const [trocando, setTrocando] = useState(false)
  const [salvando, setSalvando] = useState(false)

  const avisos = useMemo(
    () => [...leitura.avisos, ...avisosDoRascunho(rascunho)],
    [leitura.avisos, rascunho],
  )
  const descanso = diasDeDescanso(rascunho)
  const valido = esquemaRascunho.safeParse(rascunho)
  const livre = leitura.origem === 'livre'
  const pronta = leitura.origem === 'pronta'
  const recebida = leitura.origem === 'amigo'

  function pedirSalvar() {
    if (!valido.success) {
      toast.error(valido.error.issues[0]?.message ?? 'Confira a ficha')
      return
    }
    if (temFichaAtiva) setTrocando(true)
    else void salvar()
  }

  async function salvar() {
    setSalvando(true)
    const { ficha, treinos, exercicios } = fichaDoRascunho(rascunho, null, leitura.origem)
    await salvarFichaCompleta(ficha, treinos, exercicios)
    toast.success('Ficha salva')
    navigate('/', { replace: true })
  }

  const temExercicio = rascunho.treinos.some((t) => t.exercicios.length > 0)

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-28">
      <TopoPilha
        titulo={recebida ? 'Ficha recebida' : 'Revisar ficha'}
        subtitulo={rotuloOrigem(leitura.origem, avisos.length > 0)}
        aoVoltar={() =>
          pronta || recebida ? navigate(-1) : navigate('/importar', { replace: true })
        }
      />

      <div className="mt-2">
        <EditorFicha
          rascunho={rascunho}
          aoMudar={setRascunho}
          cabecalho={
            <>
              <label className="flex flex-col gap-1.5">
                <span className="text-label">Início</span>
                <Input
                  type="date"
                  value={rascunho.inicio}
                  onChange={(e) =>
                    e.target.value && setRascunho({ ...rascunho, inicio: e.target.value })
                  }
                  className="h-12 rounded-campo text-body"
                />
              </label>
              <Origem origem={leitura.origem} avisos={avisos} destaque={livre} />
              {descanso && (
                <p className="flex items-center gap-2 px-1 text-label text-muted-foreground">
                  <Moon className="size-4 shrink-0" aria-hidden /> {descanso}
                </p>
              )}
              {linhas.length > 0 && (
                <LinhasSoltas
                  linhas={linhas}
                  aoVirar={(i) => {
                    setRascunho(virarExercicio(rascunho, linhas[i]))
                    setLinhas(linhas.filter((_, j) => j !== i))
                  }}
                />
              )}
            </>
          }
          rodapeExercicio={
            livre
              ? (e) =>
                  e.confianca && (
                    <span
                      className={cn(
                        'mx-3 mb-2 self-start rounded-full px-2 py-0.5 text-micro',
                        e.confianca === 'alta'
                          ? 'bg-sucesso/15 text-sucesso'
                          : 'bg-perigo/12 text-perigo',
                      )}
                    >
                      {NOMES_CONFIANCA[e.confianca]}
                    </span>
                  )
              : undefined
          }
        />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 bg-background/90 px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] backdrop-blur-md">
        <div className="mx-auto max-w-lg">
          <Button
            size="lg"
            className="w-full"
            disabled={!temExercicio || salvando}
            onClick={pedirSalvar}
          >
            Salvar ficha
          </Button>
        </div>
      </div>

      <Confirmar
        aberto={trocando}
        aoFechar={() => setTrocando(false)}
        aoConfirmar={() => void salvar()}
        titulo={pronta ? 'Trocar a ficha ativa?' : 'Trocar a ficha atual por esta?'}
        descricao={
          pronta
            ? 'A atual continua guardada no Perfil.'
            : 'A antiga fica no histórico e seus treinos registrados não mudam.'
        }
        confirmar="Trocar"
      />
    </main>
  )
}

function Origem({
  origem,
  avisos,
  destaque,
}: {
  origem: Leitura['origem']
  avisos: string[]
  destaque: boolean
}) {
  if (!avisos.length && origem === 'modelo')
    return (
      <p className="flex items-center gap-2 rounded-campo bg-sucesso/12 px-3 py-2.5 text-label text-sucesso">
        <CheckCircle2 className="size-5 shrink-0" aria-hidden /> Tudo lido do modelo, pronto para
        salvar.
      </p>
    )
  if (!avisos.length) return null
  return (
    <section
      aria-label="Avisos"
      className={cn(
        'flex flex-col gap-1.5 rounded-campo px-3 py-2.5',
        destaque ? 'border border-perigo/40 bg-perigo/10' : 'bg-card-2',
      )}
    >
      <p
        className={cn(
          'flex items-center gap-2 text-label font-semibold',
          destaque && 'text-perigo',
        )}
      >
        <AlertTriangle className="size-4 shrink-0" aria-hidden />
        {avisos.length === 1 ? '1 aviso' : `${avisos.length} avisos`}
      </p>
      <ul className="flex flex-col gap-1 pl-6 text-label text-muted-foreground">
        {avisos.map((a, i) => (
          <li key={i} className="list-disc">
            {a}
          </li>
        ))}
      </ul>
    </section>
  )
}

function LinhasSoltas({ linhas, aoVirar }: { linhas: string[]; aoVirar: (i: number) => void }) {
  return (
    <details className="group rounded-campo bg-card-2">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-3 text-label font-semibold [&::-webkit-details-marker]:hidden">
        <span className="flex-1">Linhas não reconhecidas ({linhas.length})</span>
        <ChevronDown
          className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
          aria-hidden
        />
      </summary>
      <ul className="flex flex-col border-t border-border">
        {linhas.map((l, i) => (
          <li key={`${i}-${l}`} className="flex items-center gap-2 py-1.5 pr-1 pl-3">
            <span className="min-w-0 flex-1 text-label break-words text-muted-foreground">{l}</span>
            <Button
              variant="ghost"
              size="sm"
              className="shrink-0 text-accent-text"
              onClick={() => aoVirar(i)}
            >
              <Plus aria-hidden /> Virar exercício
            </Button>
          </li>
        ))}
      </ul>
    </details>
  )
}
