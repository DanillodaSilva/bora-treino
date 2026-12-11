import { zodResolver } from '@hookform/resolvers/zod'
import {
  ArrowLeft,
  Dumbbell,
  FileDown,
  FileUp,
  PencilLine,
  Sparkles,
  Upload,
  type LucideIcon,
} from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useRef, useState, type ReactNode } from 'react'
import { Controller, useForm, useWatch, type FieldPath } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { mola, molaSuave } from '@/app/movimento'
import { Capi } from '@/components/capi/Capi'
import { Stepper } from '@/components/shared/Stepper'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { importarBackup } from '@/db/backup'
import { novoId } from '@/db/banco'
import { salvarFichaCompleta, salvarPerfil, salvarPesagem } from '@/db/repositorios'
import { useConta } from '@/nuvem/conta'
import { agora, hojeISO } from '@/dominio/datas'
import { baixarModelo } from '@/importacao/baixarModelo'
import { FICHA_EXEMPLO } from '@/importacao/exemplo'
import { montarFicha } from '@/importacao/tipos'
import { esquemaPerfil, esquemaPeso, EXPERIENCIAS, OBJETIVOS } from '@/lib/perfil'
import { cn } from '@/lib/utils'

const esquema = esquemaPerfil.extend({ pesoKg: esquemaPeso })

type Dados = z.infer<typeof esquema>

const CAMPOS: FieldPath<Dados>[][] = [
  [],
  ['nome', 'nascimento'],
  ['alturaCm', 'pesoKg', 'pesoMetaKg'],
  ['objetivo', 'diasPorSemana', 'experiencia'],
  ['nomeMascote'],
  [],
]

const TOTAL = CAMPOS.length

export default function Abertura() {
  const navigate = useNavigate()
  const reduzido = useReducedMotion()
  const [passo, setPasso] = useState(0)
  const [direcao, setDirecao] = useState(1)
  const [salvando, setSalvando] = useState(false)
  const [atencao, setAtencao] = useState(0)

  const {
    control,
    register,
    trigger,
    getValues,
    formState: { errors },
  } = useForm<Dados>({
    resolver: zodResolver(esquema),
    mode: 'onTouched',
    defaultValues: {
      nome: useConta.getState().usuario?.nome ?? '',
      nascimento: '',
      alturaCm: 170,
      pesoKg: undefined,
      pesoMetaKg: null,
      objetivo: undefined,
      diasPorSemana: 4,
      experiencia: 'iniciante',
      nomeMascote: 'Capi',
    },
  })
  const nomeMascote = useWatch({ control, name: 'nomeMascote' })

  async function avancar() {
    if (!(await trigger(CAMPOS[passo]))) return
    setDirecao(1)
    setPasso((p) => Math.min(TOTAL - 1, p + 1))
  }

  function voltar() {
    setDirecao(-1)
    setPasso((p) => Math.max(0, p - 1))
  }

  async function finalizar(destino: 'exemplo' | 'importar' | 'manual' | 'depois') {
    if (salvando) return
    if (!(await trigger())) {
      toast.error('Confira os dados dos passos anteriores.')
      return
    }
    setSalvando(true)
    const d = getValues()
    const hoje = hojeISO()
    await salvarPerfil({
      id: 'perfil',
      nome: d.nome.trim(),
      nascimento: d.nascimento || null,
      alturaCm: Math.round(d.alturaCm),
      pesoMetaKg: d.pesoMetaKg === null ? null : Math.round(d.pesoMetaKg * 10) / 10,
      objetivo: d.objetivo,
      diasPorSemana: d.diasPorSemana,
      experiencia: d.experiencia,
      nomeMascote: d.nomeMascote.trim(),
      criadoEm: agora().toISOString(),
    })
    await salvarPesagem({
      id: novoId(),
      data: hoje,
      pesoKg: Math.round(d.pesoKg * 10) / 10,
      cinturaCm: null,
      nota: null,
    })
    if (destino === 'exemplo') {
      const { ficha, treinos, exercicios } = montarFicha(FICHA_EXEMPLO, 'exemplo', hoje)
      await salvarFichaCompleta(ficha, treinos, exercicios)
      toast.success('Ficha de exemplo salva')
    }
    const rota = { exemplo: '/', depois: '/', importar: '/importar', manual: '/ficha/editar' }
    navigate(rota[destino], { replace: true })
  }

  const variantes = {
    entra: (d: number) => (reduzido ? { opacity: 0 } : { opacity: 0, x: 48 * d }),
    centro: { opacity: 1, x: 0 },
    sai: (d: number) => (reduzido ? { opacity: 0 } : { opacity: 0, x: -48 * d }),
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col bg-background px-4 pt-[max(12px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
      <div className="flex h-12 items-center gap-2">
        {passo > 0 ? (
          <Button
            variant="ghost"
            size="icon"
            className="-ml-3"
            aria-label="Voltar"
            onClick={voltar}
          >
            <ArrowLeft aria-hidden />
          </Button>
        ) : (
          <span className="size-12" />
        )}
        <div
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-xp-trilho"
          role="progressbar"
          aria-label="Progresso do cadastro"
          aria-valuemin={1}
          aria-valuemax={TOTAL}
          aria-valuenow={passo + 1}
        >
          <motion.div
            className="h-full w-full origin-left rounded-full bg-primary"
            initial={false}
            animate={{ scaleX: (passo + 1) / TOTAL }}
            transition={reduzido ? { duration: 0 } : mola}
          />
        </div>
        <span className="tabular w-10 text-right text-label text-muted-foreground">
          {passo + 1}/{TOTAL}
        </span>
      </div>

      <form
        className="relative flex flex-1 flex-col"
        onSubmit={(e) => {
          e.preventDefault()
          if (passo < TOTAL - 1) void avancar()
        }}
        noValidate
      >
        <AnimatePresence mode="wait" initial={false} custom={direcao}>
          <motion.div
            key={passo}
            custom={direcao}
            variants={variantes}
            initial="entra"
            animate="centro"
            exit="sai"
            transition={reduzido ? { duration: 0.15 } : molaSuave}
            className="flex flex-1 flex-col pt-4"
          >
            {passo === 0 && (
              <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
                <motion.div
                  initial={reduzido ? { opacity: 0 } : { y: -80, opacity: 0 }}
                  animate={reduzido ? { opacity: 1 } : { y: [-80, 0, -18, 0], opacity: 1 }}
                  transition={
                    reduzido ? { duration: 0.15 } : { duration: 0.9, times: [0, 0.45, 0.7, 1] }
                  }
                >
                  <Capi estagio={0} humor="feliz" tamanho={200} acenando />
                </motion.div>
                <div className="flex flex-col gap-2">
                  <h1 className="text-display">Bora treinar?</h1>
                  <p className="max-w-xs text-body text-muted-foreground">
                    Eu sou a Capi e vou ficar mais forte a cada treino seu.
                  </p>
                </div>
              </div>
            )}

            {passo === 1 && (
              <Passo titulo="Sobre você" texto="Só o básico para te chamar pelo nome.">
                <Campo rotulo="Seu nome" erro={errors.nome?.message}>
                  <Input
                    {...register('nome')}
                    autoComplete="given-name"
                    maxLength={40}
                    placeholder="Como você quer ser chamado?"
                    className="h-12 rounded-campo text-body"
                    aria-invalid={!!errors.nome}
                  />
                </Campo>
                <Campo rotulo="Data de nascimento (opcional)" erro={errors.nascimento?.message}>
                  <Input
                    {...register('nascimento')}
                    type="date"
                    min="1920-01-01"
                    max={hojeISO()}
                    className="h-12 rounded-campo text-body"
                    aria-invalid={!!errors.nascimento}
                  />
                </Campo>
              </Passo>
            )}

            {passo === 2 && (
              <Passo titulo="Seu corpo" texto="O peso de hoje vira a sua primeira pesagem.">
                <Controller
                  control={control}
                  name="alturaCm"
                  render={({ field, fieldState }) => (
                    <Campo erro={fieldState.error?.message}>
                      <Stepper
                        rotulo="Altura (cm)"
                        valor={field.value ?? null}
                        aoMudar={(v) => field.onChange(v ?? undefined)}
                        passo={1}
                        min={120}
                        max={230}
                      />
                    </Campo>
                  )}
                />
                <Controller
                  control={control}
                  name="pesoKg"
                  render={({ field, fieldState }) => (
                    <Campo erro={fieldState.error?.message}>
                      <Stepper
                        rotulo="Peso atual (kg)"
                        inicial={70}
                        valor={field.value ?? null}
                        aoMudar={(v) =>
                          field.onChange(v === null ? undefined : Math.round(v * 10) / 10)
                        }
                        passo={0.1}
                        min={30}
                        max={300}
                        decimal
                      />
                    </Campo>
                  )}
                />
                <Controller
                  control={control}
                  name="pesoMetaKg"
                  render={({ field, fieldState }) => (
                    <Campo erro={fieldState.error?.message}>
                      <Stepper
                        rotulo="Peso meta (kg, opcional)"
                        inicial={getValues('pesoKg') ?? 70}
                        valor={field.value}
                        aoMudar={(v) => field.onChange(v === null ? null : Math.round(v * 10) / 10)}
                        passo={0.5}
                        min={30}
                        max={300}
                        decimal
                      />
                    </Campo>
                  )}
                />
              </Passo>
            )}

            {passo === 3 && (
              <Passo titulo="Seu objetivo" texto="Dá para mudar depois no perfil.">
                <Controller
                  control={control}
                  name="objetivo"
                  render={({ field, fieldState }) => (
                    <Campo erro={fieldState.error?.message}>
                      <div
                        role="radiogroup"
                        aria-label="Objetivo"
                        className="grid grid-cols-2 gap-2"
                      >
                        {OBJETIVOS.map((o, i) => (
                          <Opcao
                            key={o.valor}
                            ativo={field.value === o.valor}
                            onClick={() => field.onChange(o.valor)}
                            className={i === OBJETIVOS.length - 1 ? 'col-span-2' : undefined}
                          >
                            <span className="block text-body font-bold">{o.titulo}</span>
                            <span className="block text-label text-muted-foreground">
                              {o.texto}
                            </span>
                          </Opcao>
                        ))}
                      </div>
                    </Campo>
                  )}
                />
                <Controller
                  control={control}
                  name="diasPorSemana"
                  render={({ field }) => (
                    <Stepper
                      rotulo="Quantos dias por semana você treina?"
                      valor={field.value}
                      aoMudar={(v) => field.onChange(v ?? 4)}
                      passo={1}
                      min={1}
                      max={7}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="experiencia"
                  render={({ field }) => (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-micro text-muted-foreground">Experiência</span>
                      <div role="radiogroup" aria-label="Experiência" className="flex gap-2">
                        {EXPERIENCIAS.map((x) => (
                          <motion.button
                            key={x.valor}
                            type="button"
                            role="radio"
                            aria-checked={field.value === x.valor}
                            whileTap={{ scale: 0.97 }}
                            transition={mola}
                            onClick={() => field.onChange(x.valor)}
                            className={cn(
                              'h-12 flex-1 rounded-full border text-label transition-colors',
                              field.value === x.valor
                                ? 'border-primary bg-primary/14 text-accent-text'
                                : 'border-input text-foreground',
                            )}
                          >
                            {x.titulo}
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  )}
                />
              </Passo>
            )}

            {passo === 4 && (
              <Passo titulo="Sua mascote" texto="Ela cresce a cada treino que você registra.">
                <div className="grid place-items-center py-2">
                  <Capi
                    estagio={0}
                    humor="feliz"
                    tamanho={160}
                    nome={nomeMascote || 'Capi'}
                    atencao={atencao}
                  />
                </div>
                <Campo rotulo="Nome da mascote" erro={errors.nomeMascote?.message}>
                  <Input
                    {...register('nomeMascote', { onChange: () => setAtencao((n) => n + 1) })}
                    autoComplete="off"
                    maxLength={20}
                    className="h-12 rounded-campo text-body"
                    aria-invalid={!!errors.nomeMascote}
                  />
                </Campo>
              </Passo>
            )}

            {passo === 5 && (
              <Passo titulo="Sua ficha" texto="Como você quer montar o seu treino?">
                <div className="flex flex-col gap-2">
                  <OpcaoFicha
                    Icone={FileUp}
                    titulo="Importar PDF"
                    texto="Do modelo do Bora ou da sua academia"
                    onClick={() => void finalizar('importar')}
                  />
                  <OpcaoFicha
                    Icone={FileDown}
                    titulo="Baixar modelo"
                    texto="PDF para preencher ou mandar ao personal"
                    onClick={() =>
                      void baixarModelo('branco')
                        .then(() => toast.success('Modelo salvo'))
                        .catch(() => toast.error('Não deu para gerar o modelo.'))
                    }
                  />
                  <OpcaoFicha
                    Icone={Sparkles}
                    titulo="Usar ficha de exemplo"
                    texto="Treinos A, B e C para começar já"
                    onClick={() => void finalizar('exemplo')}
                  />
                  <OpcaoFicha
                    Icone={PencilLine}
                    titulo="Montar na mão"
                    texto="Digite seus treinos e exercícios"
                    onClick={() => void finalizar('manual')}
                  />
                </div>
                <Button
                  type="button"
                  variant="link"
                  className="self-center"
                  onClick={() => void finalizar('depois')}
                >
                  Fazer depois
                </Button>
              </Passo>
            )}
          </motion.div>
        </AnimatePresence>

        {passo < TOTAL - 1 && (
          <Button type="submit" size="lg" className="mt-6 w-full">
            {passo === 0 ? (
              <>
                <Dumbbell aria-hidden /> Começar
              </>
            ) : (
              'Continuar'
            )}
          </Button>
        )}
        {passo === 0 && <RestaurarBackup />}
      </form>
    </main>
  )
}

function RestaurarBackup() {
  const navigate = useNavigate()
  const entrada = useRef<HTMLInputElement>(null)
  const [ocupado, setOcupado] = useState(false)

  async function restaurar(arquivo: File) {
    setOcupado(true)
    try {
      const json: unknown = JSON.parse(await arquivo.text())
      await importarBackup(json)
      toast.success('Backup importado')
      navigate('/', { replace: true })
    } catch {
      toast.error('Esse arquivo não é um backup do Bora.')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        className="mt-2 w-full"
        disabled={ocupado}
        onClick={() => entrada.current?.click()}
      >
        <Upload aria-hidden /> Já tenho um backup
      </Button>
      <input
        ref={entrada}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        tabIndex={-1}
        aria-label="Arquivo de backup"
        onChange={(e) => {
          const arquivo = e.target.files?.[0]
          e.target.value = ''
          if (arquivo) void restaurar(arquivo)
        }}
      />
    </>
  )
}

function Passo({
  titulo,
  texto,
  children,
}: {
  titulo: string
  texto: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-title">{titulo}</h1>
        <p className="text-body text-muted-foreground">{texto}</p>
      </div>
      {children}
    </div>
  )
}

function Campo({
  rotulo,
  erro,
  children,
}: {
  rotulo?: string
  erro?: string
  children: ReactNode
}) {
  const conteudo = (
    <>
      {rotulo && <span className="text-label">{rotulo}</span>}
      {children}
      {erro && (
        <span role="alert" className="text-label text-perigo">
          {erro}
        </span>
      )}
    </>
  )
  return rotulo ? (
    <label className="flex flex-col gap-1.5">{conteudo}</label>
  ) : (
    <div className="flex flex-col gap-1.5">{conteudo}</div>
  )
}

function Opcao({
  ativo,
  onClick,
  className,
  children,
}: {
  ativo: boolean
  onClick: () => void
  className?: string
  children: ReactNode
}) {
  return (
    <motion.button
      type="button"
      role="radio"
      aria-checked={ativo}
      whileTap={{ scale: 0.98 }}
      transition={mola}
      onClick={onClick}
      className={cn(
        'min-h-18 rounded-campo border-2 p-3 text-left transition-colors',
        ativo ? 'border-primary bg-primary/10' : 'border-transparent bg-card',
        className,
      )}
    >
      {children}
    </motion.button>
  )
}

function OpcaoFicha({
  Icone,
  titulo,
  texto,
  onClick,
}: {
  Icone: LucideIcon
  titulo: string
  texto: string
  onClick: () => void
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.98 }}
      transition={mola}
      onClick={onClick}
      className="cartao flex min-h-18 items-center gap-3 p-4 text-left"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-botao bg-primary/12 text-accent-text">
        <Icone className="size-6" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-heading">{titulo}</span>
        <span className="block text-body text-muted-foreground">{texto}</span>
      </span>
    </motion.button>
  )
}
