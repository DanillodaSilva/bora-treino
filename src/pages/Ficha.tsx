import { FileUp, Link2, PencilLine, Sparkles } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { molaSuave } from '@/app/movimento'
import { resumoExercicio } from '@/components/shared/EditorFicha'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Vazio } from '@/components/shared/Vazio'
import { Button } from '@/components/ui/button'
import { useFichaAtiva, usePerfil } from '@/db/consultas'
import { salvarFichaCompleta } from '@/db/repositorios'
import { dataCurta, hojeISO, NOMES_DIAS } from '@/dominio/datas'
import { NOMES_GRUPO } from '@/dominio/grupos'
import { agruparConjuntos, nomeDoConjunto } from '@/dominio/ordem'
import { duracaoEstimadaMin } from '@/dominio/plano'
import { FICHA_EXEMPLO } from '@/importacao/exemplo'
import { montarFicha, rascunhoDeFicha, type RascunhoExercicio } from '@/importacao/tipos'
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
            <Button onClick={() => navigate('/importar')}>
              <FileUp aria-hidden /> Importar PDF
            </Button>
            <Button
              variant="secondary"
              onClick={async () => {
                const { ficha, treinos, exercicios } = montarFicha(
                  FICHA_EXEMPLO,
                  'exemplo',
                  hojeISO(),
                )
                await salvarFichaCompleta(ficha, treinos, exercicios)
                toast.success('Ficha salva')
              }}
            >
              <Sparkles aria-hidden /> Usar ficha de exemplo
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
                            <LinhaExercicio exercicio={e} perfil={perfil} />
                          </li>
                        ))}
                      </ul>
                    </li>
                  ) : (
                    <li key={membros[0].id} className="py-2.5">
                      <LinhaExercicio exercicio={membros[0]} perfil={perfil} />
                    </li>
                  ),
                )}
              </ul>
            </motion.li>
          )
        })}
      </ol>
    </main>
  )
}

function LinhaExercicio({
  exercicio: e,
  perfil,
}: {
  exercicio: RascunhoExercicio
  perfil?: Perfil | null
}) {
  return (
    <>
      <p className="line-clamp-2 text-body font-semibold">{e.nome}</p>
      <p className="tabular text-label text-muted-foreground">
        {NOMES_GRUPO[e.grupo]} · {resumoExercicio(e, perfil)}
      </p>
      {e.observacao && <p className="text-label text-muted-foreground italic">{e.observacao}</p>}
    </>
  )
}
