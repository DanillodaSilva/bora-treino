import { FileUp, Link2, PencilLine, Send, Sparkles, TicketCheck } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { molaSuave } from '@/app/movimento'
import { BotaoComoFazer, FolhaComoFazer } from '@/components/capi/treino/FolhaComoFazer'
import { FolhaMandarFicha } from '@/components/fichas/FolhaMandarFicha'
import { resumoExercicio } from '@/components/shared/EditorFicha'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Vazio } from '@/components/shared/Vazio'
import { Button } from '@/components/ui/button'
import { useFichaAtiva, usePerfil } from '@/db/consultas'
import { dataCurta, NOMES_DIAS } from '@/dominio/datas'
import { NOMES_GRUPO } from '@/dominio/grupos'
import { agruparConjuntos, nomeDoConjunto } from '@/dominio/ordem'
import { duracaoEstimadaMin } from '@/dominio/plano'
import { rascunhoDeFicha, type RascunhoExercicio } from '@/importacao/tipos'
import type { OrigemFicha, Perfil } from '@/tipos'

const ORIGENS: Record<OrigemFicha, string> = {
  modelo: 'Importada do modelo',
  sintaxe: 'Importada pela sintaxe',
  livre: 'Importada de PDF livre',
  manual: 'Montada na mão',
  exemplo: 'Ficha de exemplo',
  pronta: 'Ficha pronta',
  amigo: 'Recebida de um amigo',
}

export default function Ficha() {
  const [mandando, setMandando] = useState(false)
  const [ensinando, setEnsinando] = useState<string | null>(null)
  const navigate = useNavigate()
  const reduzido = useReducedMotion()
  const completa = useFichaAtiva()
  const perfil = usePerfil()
  const voltar = () => (history.length > 1 ? navigate(-1) : navigate('/'))

  if (completa === undefined) return <main className="min-h-dvh bg-background" aria-busy="true" />

  if (completa === null) {
    return (
      <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-8">
        <TopoPilha titulo="Minha ficha" aoVoltar={voltar} />
        <div className="cartao mt-2">
          <Vazio titulo="Você ainda não tem ficha" texto="Escolha como montar o seu treino.">
            <Button onClick={() => navigate('/fichas-prontas')}>
              <Sparkles aria-hidden /> Escolher ficha pronta
            </Button>
            <Button variant="secondary" onClick={() => navigate('/importar')}>
              <FileUp aria-hidden /> Importar PDF
            </Button>
            <Button variant="secondary" onClick={() => navigate('/importar/codigo')}>
              <TicketCheck aria-hidden /> Tenho um código
            </Button>
            <Button variant="secondary" onClick={() => navigate('/ficha/editar')}>
              <PencilLine aria-hidden /> Montar na mão
            </Button>
          </Vazio>
        </div>
      </main>
    )
  }

  const rascunho = rascunhoDeFicha(completa)

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-8">
      <TopoPilha
        titulo={completa.ficha.nome}
        subtitulo={`${ORIGENS[completa.ficha.origem]} · desde ${dataCurta(completa.ficha.inicio)}`}
        aoVoltar={voltar}
        acao={
          <Button size="sm" variant="secondary" onClick={() => navigate('/ficha/editar')}>
            <PencilLine aria-hidden /> Editar
          </Button>
        }
      />
      <ol className="mt-2 flex flex-col gap-3">
        {completa.treinos.map((t, i) => {
          const exercicios = completa.exercicios[t.id] ?? []
          const linhas = rascunho.treinos.find((r) => r.id === t.id)?.exercicios ?? []
          return (
            <motion.li
              key={t.id}
              className="cartao p-4"
              initial={reduzido ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...molaSuave, delay: i < 8 ? i * 0.04 : 0 }}
            >
              <div className="mb-3 flex items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-botao bg-primary/12 text-title text-accent-text">
                  {t.letra}
                </span>
                <div className="min-w-0">
                  <h2 className="line-clamp-2 text-heading">{t.nome}</h2>
                  <p className="tabular text-label text-muted-foreground">
                    {t.dias.length ? t.dias.map((d) => NOMES_DIAS[d].curto).join(', ') : 'Sem dia'}{' '}
                    · ~{duracaoEstimadaMin(exercicios)} min
                  </p>
                </div>
              </div>
              <ul className="flex flex-col divide-y divide-border">
                {agruparConjuntos(linhas).map((membros) =>
                  membros.length > 1 ? (
                    <li key={membros[0].id} className="relative py-2.5 pl-3">
                      <span
                        className="absolute inset-y-2.5 left-0 w-1 rounded-full bg-primary"
                        aria-hidden
                      />
                      <p className="flex items-center gap-1.5 text-label text-accent-text">
                        <Link2 className="size-4" aria-hidden />
                        {nomeDoConjunto(membros.length)}
                      </p>
                      <ul>
                        {membros.map((e) => (
                          <li key={e.id} className="pt-2">
                            <LinhaExercicio
                              exercicio={e}
                              perfil={perfil}
                              aoEnsinar={setEnsinando}
                            />
                          </li>
                        ))}
                      </ul>
                    </li>
                  ) : (
                    <li key={membros[0].id} className="py-2.5">
                      <LinhaExercicio
                        exercicio={membros[0]}
                        perfil={perfil}
                        aoEnsinar={setEnsinando}
                      />
                    </li>
                  ),
                )}
              </ul>
            </motion.li>
          )
        })}
      </ol>
      <Button variant="secondary" className="mt-3 w-full" onClick={() => setMandando(true)}>
        <Send aria-hidden /> Mandar ficha
      </Button>
      <FolhaMandarFicha
        ficha={mandando ? completa.ficha : null}
        aoFechar={() => setMandando(false)}
      />
      <FolhaComoFazer nome={ensinando} aoFechar={() => setEnsinando(null)} />
    </main>
  )
}

function LinhaExercicio({
  exercicio: e,
  perfil,
  aoEnsinar,
}: {
  exercicio: RascunhoExercicio
  perfil?: Perfil | null
  aoEnsinar: (nome: string) => void
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-body font-semibold">{e.nome}</p>
        <p className="tabular text-label text-muted-foreground">
          {NOMES_GRUPO[e.grupo]} · {resumoExercicio(e, perfil)}
        </p>
        {e.observacao && <p className="text-label text-muted-foreground italic">{e.observacao}</p>}
      </div>
      <BotaoComoFazer nome={e.nome} aoAbrir={() => aoEnsinar(e.nome)} />
    </div>
  )
}
