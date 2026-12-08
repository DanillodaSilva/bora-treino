import { GripVertical, Plus, Trash2 } from 'lucide-react'
import { motion, Reorder, useDragControls, useReducedMotion } from 'motion/react'
import { useState, type ReactNode } from 'react'
import { mola } from '@/app/movimento'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { usePerfil } from '@/db/consultas'
import { definirUnidade } from '@/db/repositorios'
import { NOMES_DIAS } from '@/dominio/datas'
import { fmtCarga, normalizarNome } from '@/dominio/formatos'
import { GRUPOS, grupoAutomatico, NOMES_GRUPO } from '@/dominio/grupos'
import {
  esquemaExercicio,
  exercicioVazio,
  LETRAS,
  MAX_TREINOS,
  renomeiaHistorico,
  treinoVazio,
  type RascunhoExercicio,
  type RascunhoFicha,
  type RascunhoTreino,
} from '@/importacao/tipos'
import { configDaChave } from '@/dominio/unidades'
import { cn } from '@/lib/utils'
import type { ConfigUnidade, DiaSemana, Grupo } from '@/tipos'
import { Confirmar } from './Confirmar'
import { Folha } from './Folha'
import { CamposUnidade, configFinal } from './FolhaUnidade'
import { Stepper } from './Stepper'

const DIAS: DiaSemana[] = [1, 2, 3, 4, 5, 6, 7]

export function resumoExercicio(e: RascunhoExercicio): string {
  const reps =
    e.repsMin !== null && e.repsMax !== null && e.repsMin !== e.repsMax
      ? `${e.repsMin}–${e.repsMax}`
      : (e.repsMax ?? e.repsMin ?? e.repsTexto ?? '–')
  const partes = [`${e.series} × ${reps}`]
  if (e.descansoSeg !== null) partes.push(`${e.descansoSeg} s`)
  if (e.cargaInicialKg !== null) partes.push(fmtCarga(e.cargaInicialKg))
  return partes.join(' · ')
}

interface Props {
  rascunho: RascunhoFicha
  aoMudar: (r: RascunhoFicha) => void
  cabecalho?: ReactNode
  rodapeExercicio?: (e: RascunhoExercicio) => ReactNode
}

export function EditorFicha({ rascunho, aoMudar, cabecalho, rodapeExercicio }: Props) {
  const [editando, setEditando] = useState<{
    treinoId: string
    exercicio: RascunhoExercicio
  } | null>(null)
  const [apagandoTreino, setApagandoTreino] = useState<string | null>(null)

  function mudarTreino(id: string, f: (t: RascunhoTreino) => RascunhoTreino) {
    aoMudar({ ...rascunho, treinos: rascunho.treinos.map((t) => (t.id === id ? f(t) : t)) })
  }

  function salvarExercicio(treinoId: string, e: RascunhoExercicio) {
    mudarTreino(treinoId, (t) => {
      const existe = t.exercicios.some((x) => x.id === e.id)
      return {
        ...t,
        exercicios: existe
          ? t.exercicios.map((x) => (x.id === e.id ? e : x))
          : [...t.exercicios, e],
      }
    })
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="text-label">Nome da ficha</span>
        <Input
          value={rascunho.nome}
          maxLength={60}
          onChange={(e) => aoMudar({ ...rascunho, nome: e.target.value })}
          className="h-12 rounded-campo text-body"
        />
      </label>
      {cabecalho}

      {rascunho.treinos.map((t, i) => (
        <section
          key={t.id}
          className="cartao flex flex-col gap-3 p-3"
          aria-label={`Treino ${LETRAS[i]}`}
        >
          <div className="flex items-center gap-2">
            <span className="grid size-12 shrink-0 place-items-center rounded-botao bg-primary/12 text-title text-accent-text">
              {LETRAS[i]}
            </span>
            <Input
              value={t.nome}
              maxLength={60}
              aria-label={`Nome do treino ${LETRAS[i]}`}
              onChange={(e) => mudarTreino(t.id, (x) => ({ ...x, nome: e.target.value }))}
              className="h-12 flex-1 rounded-campo text-body font-semibold"
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Apagar treino ${LETRAS[i]}`}
              onClick={() => setApagandoTreino(t.id)}
            >
              <Trash2 aria-hidden />
            </Button>
          </div>

          <div
            role="group"
            aria-label={`Dias do treino ${LETRAS[i]}`}
            className="grid grid-cols-7 gap-1"
          >
            {DIAS.map((d) => {
              const ativo = t.dias.includes(d)
              return (
                <motion.button
                  key={d}
                  type="button"
                  aria-pressed={ativo}
                  aria-label={NOMES_DIAS[d].longo}
                  whileTap={{ scale: 0.94 }}
                  transition={mola}
                  onClick={() =>
                    mudarTreino(t.id, (x) => ({
                      ...x,
                      dias: ativo ? x.dias.filter((y) => y !== d) : [...x.dias, d],
                    }))
                  }
                  className={cn(
                    'h-12 rounded-full text-micro transition-colors',
                    ativo
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-card-2 text-muted-foreground',
                  )}
                >
                  {NOMES_DIAS[d].curto}
                </motion.button>
              )
            })}
          </div>

          <Reorder.Group
            axis="y"
            values={t.exercicios}
            onReorder={(lista) => mudarTreino(t.id, (x) => ({ ...x, exercicios: lista }))}
            className="flex flex-col gap-1.5"
          >
            {t.exercicios.map((e) => (
              <ItemExercicio
                key={e.id}
                exercicio={e}
                aoAbrir={() => setEditando({ treinoId: t.id, exercicio: e })}
                rodape={rodapeExercicio?.(e)}
              />
            ))}
          </Reorder.Group>
          {!t.exercicios.length && (
            <p className="px-1 text-label text-muted-foreground">Nenhum exercício ainda.</p>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="self-start text-accent-text"
            onClick={() => setEditando({ treinoId: t.id, exercicio: exercicioVazio() })}
          >
            <Plus aria-hidden /> Adicionar exercício
          </Button>
        </section>
      ))}

      {rascunho.treinos.length < MAX_TREINOS && (
        <Button
          variant="outline"
          onClick={() =>
            aoMudar({
              ...rascunho,
              treinos: [...rascunho.treinos, treinoVazio(rascunho.treinos.length)],
            })
          }
        >
          <Plus aria-hidden /> Adicionar treino {LETRAS[rascunho.treinos.length]}
        </Button>
      )}

      <FolhaExercicio
        key={editando?.exercicio.id ?? 'fechada'}
        exercicio={editando?.exercicio ?? null}
        novo={
          !!editando &&
          !rascunho.treinos
            .find((t) => t.id === editando.treinoId)
            ?.exercicios.some((x) => x.id === editando.exercicio.id)
        }
        aoFechar={() => setEditando(null)}
        aoSalvar={(e) => editando && salvarExercicio(editando.treinoId, e)}
        aoApagar={() =>
          editando &&
          mudarTreino(editando.treinoId, (t) => ({
            ...t,
            exercicios: t.exercicios.filter((x) => x.id !== editando.exercicio.id),
          }))
        }
      />

      <Confirmar
        aberto={apagandoTreino !== null}
        aoFechar={() => setApagandoTreino(null)}
        aoConfirmar={() =>
          aoMudar({ ...rascunho, treinos: rascunho.treinos.filter((t) => t.id !== apagandoTreino) })
        }
        titulo="Apagar este treino?"
        descricao="Os treinos já registrados continuam no histórico."
        confirmar="Apagar"
        perigo
      />
    </div>
  )
}

function ItemExercicio({
  exercicio,
  aoAbrir,
  rodape,
}: {
  exercicio: RascunhoExercicio
  aoAbrir: () => void
  rodape?: ReactNode
}) {
  const controles = useDragControls()
  const reduzido = useReducedMotion()
  const aviso = exercicio.confianca === 'media' || exercicio.confianca === 'baixa'
  return (
    <Reorder.Item
      value={exercicio}
      dragListener={false}
      dragControls={controles}
      whileDrag={reduzido ? undefined : { scale: 1.02, boxShadow: '0 8px 24px rgb(0 0 0 / 0.14)' }}
      className={cn(
        'flex flex-col rounded-campo border bg-card-2',
        aviso ? 'border-dashed border-perigo/60' : 'border-transparent',
      )}
    >
      <div className="flex items-center">
        <button
          type="button"
          aria-label={`Arrastar ${exercicio.nome || 'exercício'}`}
          onPointerDown={(e) => controles.start(e)}
          className="grid size-12 shrink-0 cursor-grab touch-none place-items-center text-muted-foreground"
        >
          <GripVertical className="size-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={aoAbrir}
          className="min-h-14 min-w-0 flex-1 py-2 pr-3 text-left"
        >
          <span className="block truncate text-body font-semibold">
            {exercicio.nome || 'Sem nome'}
          </span>
          <span className="tabular block truncate text-label text-muted-foreground">
            {NOMES_GRUPO[exercicio.grupo]} · {resumoExercicio(exercicio)}
          </span>
        </button>
      </div>
      {rodape}
    </Reorder.Item>
  )
}

function FolhaExercicio({
  exercicio,
  novo,
  aoFechar,
  aoSalvar,
  aoApagar,
}: {
  exercicio: RascunhoExercicio | null
  novo: boolean
  aoFechar: () => void
  aoSalvar: (e: RascunhoExercicio) => void
  aoApagar: () => void
}) {
  const [e, setE] = useState<RascunhoExercicio | null>(exercicio)
  const [grupoManual, setGrupoManual] = useState(!novo)
  const [erros, setErros] = useState<Record<string, string>>({})
  const [confirmandoNome, setConfirmandoNome] = useState(false)
  const perfil = usePerfil()
  const [unidadeEditada, setUnidadeEditada] = useState<ConfigUnidade | null>(null)
  const unidade = unidadeEditada ?? configDaChave(perfil, normalizarNome(e?.nome ?? ''))

  function campo<K extends keyof RascunhoExercicio>(k: K, v: RascunhoExercicio[K]) {
    setE((atual) => (atual ? { ...atual, [k]: v } : atual))
  }

  function concluir(final: RascunhoExercicio) {
    if (unidadeEditada) void definirUnidade(normalizarNome(final.nome), configFinal(unidadeEditada))
    aoSalvar({ ...final, nome: final.nome.trim(), confianca: undefined })
    aoFechar()
  }

  function validar() {
    if (!e) return
    const r = esquemaExercicio.safeParse(e)
    if (!r.success) {
      const novos: Record<string, string> = {}
      for (const i of r.error.issues) novos[String(i.path[0])] ??= i.message
      setErros(novos)
      return
    }
    if (renomeiaHistorico(e, e.nome)) return setConfirmandoNome(true)
    concluir(e)
  }

  return (
    <Folha
      aberta={exercicio !== null}
      aoFechar={aoFechar}
      titulo={novo ? 'Novo exercício' : 'Editar exercício'}
    >
      {e && (
        <form
          className="flex flex-col gap-3 pb-2"
          onSubmit={(ev) => {
            ev.preventDefault()
            validar()
          }}
          noValidate
        >
          <Linha rotulo="Nome" erro={erros.nome}>
            <Input
              value={e.nome}
              maxLength={60}
              autoComplete="off"
              placeholder="Ex.: Supino reto com barra"
              onChange={(ev) => {
                const nome = ev.target.value
                setE({ ...e, nome, grupo: grupoManual ? e.grupo : grupoAutomatico(nome) })
              }}
              className="h-12 rounded-campo text-body"
              aria-invalid={!!erros.nome}
            />
          </Linha>
          <Linha rotulo="Grupo">
            <select
              value={e.grupo}
              onChange={(ev) => {
                setGrupoManual(true)
                campo('grupo', ev.target.value as Grupo)
              }}
              className="h-12 rounded-campo border border-input bg-transparent px-3 text-body outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {GRUPOS.map((g) => (
                <option key={g} value={g}>
                  {NOMES_GRUPO[g]}
                </option>
              ))}
            </select>
          </Linha>
          <Stepper
            rotulo="Séries"
            valor={e.series}
            aoMudar={(v) => campo('series', v ?? 1)}
            passo={1}
            min={1}
            max={10}
          />
          <div className="grid grid-cols-2 gap-2">
            <Stepper
              rotulo="Reps mín."
              valor={e.repsMin}
              aoMudar={(v) => campo('repsMin', v)}
              passo={1}
              min={1}
              max={100}
              inicial={8}
            />
            <Stepper
              rotulo="Reps máx."
              valor={e.repsMax}
              aoMudar={(v) => campo('repsMax', v)}
              passo={1}
              min={1}
              max={100}
              inicial={12}
            />
          </div>
          {erros.repsMin && (
            <p role="alert" className="-mt-2 text-label text-perigo">
              {erros.repsMin}
            </p>
          )}
          {e.repsMin === null && e.repsMax === null && (
            <Linha rotulo="Repetições em texto">
              <Input
                value={e.repsTexto ?? ''}
                maxLength={30}
                placeholder="Ex.: até a falha"
                onChange={(ev) => campo('repsTexto', ev.target.value || null)}
                className="h-12 rounded-campo text-body"
              />
            </Linha>
          )}
          <Stepper
            rotulo="Descanso (s)"
            valor={e.descansoSeg}
            aoMudar={(v) => campo('descansoSeg', v)}
            passo={15}
            min={0}
            max={600}
            inicial={90}
          />
          <CamposUnidade config={unidade} aoMudar={setUnidadeEditada} />
          {unidade.unidade === 'kg' && (
            <div className="grid grid-cols-2 gap-2">
              <Stepper
                rotulo="Carga inicial (kg)"
                valor={e.cargaInicialKg}
                aoMudar={(v) => campo('cargaInicialKg', v === null ? null : Math.round(v * 4) / 4)}
                passo={e.incrementoKg}
                min={0}
                max={500}
                decimal
                inicial={10}
              />
              <Stepper
                rotulo="Incremento (kg)"
                valor={e.incrementoKg}
                aoMudar={(v) => campo('incrementoKg', v === null ? 2.5 : Math.round(v * 4) / 4)}
                passo={0.25}
                min={0.25}
                max={20}
                decimal
              />
            </div>
          )}
          <Linha rotulo="Observação" erro={erros.observacao}>
            <Input
              value={e.observacao ?? ''}
              maxLength={120}
              placeholder="Ex.: descer controlando"
              onChange={(ev) => campo('observacao', ev.target.value || null)}
              className="h-12 rounded-campo text-body"
            />
          </Linha>
          <Button type="submit">{novo ? 'Adicionar' : 'Salvar exercício'}</Button>
          {!novo && (
            <Button
              variant="ghost"
              className="text-perigo"
              onClick={() => {
                aoApagar()
                aoFechar()
              }}
            >
              <Trash2 aria-hidden /> Apagar exercício
            </Button>
          )}
        </form>
      )}
      <Confirmar
        aberto={confirmandoNome}
        aoFechar={() => setConfirmandoNome(false)}
        aoConfirmar={() => e && concluir(e)}
        titulo="Renomear separa o histórico deste exercício. Continuar?"
        confirmar="Renomear"
      />
    </Folha>
  )
}

function Linha({ rotulo, erro, children }: { rotulo: string; erro?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-label">{rotulo}</span>
      {children}
      {erro && (
        <span role="alert" className="text-label text-perigo">
          {erro}
        </span>
      )}
    </label>
  )
}
