import { Ellipsis, GripVertical, Link2, PencilLine, Plus, Trash2, Unlink2 } from 'lucide-react'
import { motion, Reorder, useDragControls, useReducedMotion } from 'motion/react'
import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { mola } from '@/app/movimento'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { novoId } from '@/db/banco'
import { usePerfil, useTemSeries } from '@/db/consultas'
import { definirUnidade } from '@/db/repositorios'
import { pctDoCorpo, usaPesoDoCorpo } from '@/dominio/corpoNaSerie'
import { NOMES_DIAS } from '@/dominio/datas'
import { fmtAjuste, fmtCarga, fmtFaixa, normalizarNome } from '@/dominio/formatos'
import { FAIXA_PADRAO, PASSO_SEGUNDOS, SEGUNDOS_MAX, SEGUNDOS_MIN } from '@/dominio/formatoSerie'
import { GRUPOS, grupoAutomatico, NOMES_GRUPO } from '@/dominio/grupos'
import {
  agruparConjuntos,
  juntarComProximo,
  nomeDoConjunto,
  normalizarConjuntos,
  podeJuntar,
  separarDoConjunto,
} from '@/dominio/ordem'
import {
  esquemaExercicio,
  exercicioVazio,
  faixaDoNome,
  LETRAS,
  MAX_TREINOS,
  renomeiaHistorico,
  treinoVazio,
  type RascunhoExercicio,
  type RascunhoFicha,
  type RascunhoTreino,
} from '@/importacao/tipos'
import { configDaChave, unidadeDaCarga } from '@/dominio/unidades'
import { cn } from '@/lib/utils'
import type { ConfigUnidade, DiaSemana, Grupo, Perfil, TipoSerie } from '@/tipos'
import { Confirmar } from './Confirmar'
import { Folha } from './Folha'
import { CamposUnidade, configFinal } from './CamposUnidade'
import { OpcaoMenu } from './OpcaoMenu'
import { Segmentado } from './Segmentado'
import { Stepper } from './Stepper'

const DIAS: DiaSemana[] = [1, 2, 3, 4, 5, 6, 7]

const CONTAR: { valor: TipoSerie; rotulo: string }[] = [
  { valor: 'reps', rotulo: 'Repetições' },
  { valor: 'tempo', rotulo: 'Tempo' },
]

export function resumoExercicio(e: RascunhoExercicio, perfil?: Perfil | null): string {
  const config = configDaChave(perfil, normalizarNome(e.nome))
  const { unidade } = unidadeDaCarga(config, e.tipo === 'tempo')
  const partes = [`${e.series} × ${fmtFaixa(e) ?? '–'}`]
  if (e.descansoSeg !== null) partes.push(`${e.descansoSeg} s`)
  if (e.cargaInicialKg !== null) {
    partes.push((unidade === 'corpo' ? fmtAjuste : fmtCarga)(e.cargaInicialKg))
  }
  return partes.join(' · ')
}

interface Props {
  rascunho: RascunhoFicha
  aoMudar: (r: RascunhoFicha) => void
  cabecalho?: ReactNode
  rodapeExercicio?: (e: RascunhoExercicio) => ReactNode
}

export function EditorFicha({ rascunho, aoMudar, cabecalho, rodapeExercicio }: Props) {
  const perfil = usePerfil()
  const [editando, setEditando] = useState<{
    treinoId: string
    exercicio: RascunhoExercicio
  } | null>(null)
  const [menu, setMenu] = useState<{ treinoId: string; id: string } | null>(null)
  const [apagandoTreino, setApagandoTreino] = useState<string | null>(null)

  function mudarTreino(id: string, f: (t: RascunhoTreino) => RascunhoTreino) {
    aoMudar({ ...rascunho, treinos: rascunho.treinos.map((t) => (t.id === id ? f(t) : t)) })
  }

  function mudarExercicios(id: string, f: (lista: RascunhoExercicio[]) => RascunhoExercicio[]) {
    mudarTreino(id, (t) => ({ ...t, exercicios: f(t.exercicios) }))
  }

  function soltar(t: RascunhoTreino) {
    const lista = normalizarConjuntos(t.exercicios)
    if (lista.every((e, i) => e === t.exercicios[i])) return
    mudarExercicios(t.id, () => lista)
    toast('Bi-set separado')
  }

  const doMenu = rascunho.treinos.find((t) => t.id === menu?.treinoId)?.exercicios ?? []
  const exercicioMenu = doMenu.find((e) => e.id === menu?.id) ?? null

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
            className="flex flex-col"
          >
            {agruparConjuntos(t.exercicios).flatMap((membros) =>
              membros.map((e, posicao) => (
                <ItemExercicio
                  key={e.id}
                  exercicio={e}
                  resumo={resumoExercicio(e, perfil)}
                  posicao={posicao}
                  membros={membros.length}
                  aoSoltar={() => soltar(t)}
                  aoAbrirMenu={() => setMenu({ treinoId: t.id, id: e.id })}
                  aoAbrir={() => setEditando({ treinoId: t.id, exercicio: e })}
                  rodape={rodapeExercicio?.(e)}
                />
              )),
            )}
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
          mudarExercicios(editando.treinoId, (lista) =>
            normalizarConjuntos(lista.filter((x) => x.id !== editando.exercicio.id)),
          )
        }
      />

      <Folha
        aberta={exercicioMenu !== null}
        aoFechar={() => setMenu(null)}
        titulo={exercicioMenu?.nome ?? ''}
      >
        {menu && exercicioMenu && (
          <ul className="flex flex-col gap-1 pb-2">
            <OpcaoMenu
              icone={<PencilLine aria-hidden />}
              texto="Editar exercício"
              onClick={() => {
                setEditando({ treinoId: menu.treinoId, exercicio: exercicioMenu })
                setMenu(null)
              }}
            />
            {podeJuntar(doMenu, menu.id) && (
              <OpcaoMenu
                icone={<Link2 aria-hidden />}
                texto="Juntar com o próximo"
                onClick={() => {
                  mudarExercicios(menu.treinoId, (l) => juntarComProximo(l, menu.id, novoId()))
                  setMenu(null)
                }}
              />
            )}
            {exercicioMenu.conjunto && (
              <OpcaoMenu
                icone={<Unlink2 aria-hidden />}
                texto="Separar"
                onClick={() => {
                  mudarExercicios(menu.treinoId, (l) => separarDoConjunto(l, menu.id))
                  setMenu(null)
                }}
              />
            )}
          </ul>
        )}
      </Folha>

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
  resumo,
  posicao,
  membros,
  aoAbrir,
  aoAbrirMenu,
  aoSoltar,
  rodape,
}: {
  exercicio: RascunhoExercicio
  resumo: string
  posicao: number
  membros: number
  aoAbrir: () => void
  aoAbrirMenu: () => void
  aoSoltar: () => void
  rodape?: ReactNode
}) {
  const controles = useDragControls()
  const reduzido = useReducedMotion()
  const junto = membros > 1
  const aviso = exercicio.confianca === 'media' || exercicio.confianca === 'baixa'
  return (
    <Reorder.Item
      value={exercicio}
      dragListener={false}
      dragControls={controles}
      onDragEnd={aoSoltar}
      whileDrag={reduzido ? undefined : { scale: 1.02, boxShadow: '0 8px 24px rgb(0 0 0 / 0.14)' }}
      className={cn(
        'relative flex flex-col overflow-hidden rounded-campo border bg-card-2',
        aviso ? 'border-dashed border-perigo/60' : 'border-transparent',
        posicao > 0 ? 'rounded-t-none' : 'mt-1.5 first:mt-0',
        posicao < membros - 1 && 'rounded-b-none',
      )}
    >
      {junto && <span className="absolute inset-y-0 left-0 w-1 bg-primary" aria-hidden />}
      {junto && posicao === 0 && (
        <p className="flex items-center gap-1.5 px-4 pt-2.5 text-label text-accent-text">
          <Link2 className="size-4" aria-hidden />
          {nomeDoConjunto(membros)}
        </p>
      )}
      <div className="flex items-center">
        <button
          type="button"
          aria-label={`Arrastar ${exercicio.nome || 'exercício'}`}
          onPointerDown={(e) => controles.start(e)}
          className="grid size-12 shrink-0 cursor-grab touch-none place-items-center text-muted-foreground"
        >
          <GripVertical className="size-5" aria-hidden />
        </button>
        <button type="button" onClick={aoAbrir} className="min-h-14 min-w-0 flex-1 py-2 text-left">
          <span className="line-clamp-2 text-body font-semibold">
            {exercicio.nome || 'Sem nome'}
          </span>
          <span className="tabular block text-label text-muted-foreground">
            {NOMES_GRUPO[exercicio.grupo]} · {resumo}
          </span>
        </button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Opções de ${exercicio.nome || 'exercício'}`}
          onClick={aoAbrirMenu}
        >
          <Ellipsis aria-hidden />
        </Button>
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
  const [tipoManual, setTipoManual] = useState(!novo)
  const [erros, setErros] = useState<Record<string, string>>({})
  const [confirmandoNome, setConfirmandoNome] = useState(false)
  const perfil = usePerfil()
  const [unidadeEditada, setUnidadeEditada] = useState<ConfigUnidade | null>(null)
  const tempo = e?.tipo === 'tempo'
  const chave = normalizarNome(e?.nome ?? '')
  const temSeries = useTemSeries(chave)
  const contaCorpo =
    !tempo && !perfil?.unidades?.[chave] && temSeries === false && usaPesoDoCorpo(e?.nome ?? '')
  const unidade =
    unidadeEditada ??
    (contaCorpo
      ? { unidade: 'corpo' as const, kgPorPlaca: null, pctCorpo: pctDoCorpo(e?.nome ?? '') }
      : configDaChave(perfil, chave))
  const naTela = unidadeDaCarga(unidade, tempo).unidade

  function campo<K extends keyof RascunhoExercicio>(k: K, v: RascunhoExercicio[K]) {
    setE((atual) => (atual ? { ...atual, [k]: v } : atual))
  }

  function concluir(final: RascunhoExercicio) {
    if (unidadeEditada)
      void definirUnidade(
        normalizarNome(final.nome),
        configFinal(unidadeEditada, final.nome, final.tipo === 'tempo'),
      )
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
                setE({
                  ...e,
                  nome,
                  grupo: grupoManual ? e.grupo : grupoAutomatico(nome),
                  ...(!tipoManual && faixaDoNome(nome)),
                })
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
          <Segmentado
            rotulo="Contar"
            opcoes={CONTAR}
            valor={tempo ? 'tempo' : 'reps'}
            aoMudar={(tipo) => {
              setTipoManual(true)
              setErros({})
              const vazia = e.segMin == null && e.segMax == null
              setE({ ...e, tipo, ...(tipo === 'tempo' && vazia && FAIXA_PADRAO) })
            }}
          />
          {tempo ? (
            <div className="grid grid-cols-2 gap-2">
              <Stepper
                rotulo="Segundos mín."
                valor={e.segMin ?? null}
                aoMudar={(v) => campo('segMin', v)}
                passo={PASSO_SEGUNDOS}
                min={SEGUNDOS_MIN}
                max={SEGUNDOS_MAX}
                inicial={FAIXA_PADRAO.segMin}
              />
              <Stepper
                rotulo="Segundos máx."
                valor={e.segMax ?? null}
                aoMudar={(v) => campo('segMax', v)}
                passo={PASSO_SEGUNDOS}
                min={SEGUNDOS_MIN}
                max={SEGUNDOS_MAX}
                inicial={FAIXA_PADRAO.segMax}
              />
            </div>
          ) : (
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
          )}
          {(erros.repsMin || erros.segMin) && (
            <p role="alert" className="-mt-2 text-label text-perigo">
              {erros.repsMin || erros.segMin}
            </p>
          )}
          {!tempo && e.repsMin === null && e.repsMax === null && (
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
          <CamposUnidade config={unidade} nome={e.nome} tempo={tempo} aoMudar={setUnidadeEditada} />
          {naTela !== 'placa' && (
            <div className="grid grid-cols-2 gap-2">
              <Stepper
                rotulo={naTela === 'corpo' ? 'Lastro inicial (kg)' : 'Carga inicial (kg)'}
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
