import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'motion/react'
import {
  ChevronRight,
  ClipboardList,
  Coins,
  Download,
  ExternalLink,
  FileDown,
  FileText,
  FileUp,
  Laptop,
  Lock,
  Moon,
  PencilLine,
  RotateCcw,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  UserX,
  type LucideIcon,
} from 'lucide-react'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import type { z } from 'zod'
import { molaSuave } from '@/app/movimento'
import { useMedalhas, useMissoes } from '@/app/useMissoes'
import { MedalhaIcone } from '@/components/motivacao/MedalhaIcone'
import { MEDALHAS } from '@/dominio/medalhas'
import { useEstreiaHumor } from '@/components/capi/estreia'
import { CartaoAcademias } from '@/components/academias/CartaoAcademias'
import { CartaoAtualizacao } from '@/components/atualizacao/CartaoAtualizacao'
import { Capi } from '@/components/capi/Capi'
import { Cena, temCenario } from '@/components/capi/cenarios'
import { BarraXp } from '@/components/shared/BarraXp'
import { FolhaMandarFicha } from '@/components/fichas/FolhaMandarFicha'
import { CartaoConta } from '@/components/shared/CartaoConta'
import { CartaoLembretes } from '@/components/shared/CartaoLembretes'
import { CartaoRegistroRapido } from '@/components/shared/CartaoRegistroRapido'
import { CartaoSaude } from '@/components/shared/CartaoSaude'
import { CartaoTreino } from '@/components/shared/CartaoTreino'
import { Confirmar } from '@/components/shared/Confirmar'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { esquemaBackup, exportarBackup, importarBackup } from '@/db/backup'
import { useFichaAtiva, useFichas, useHistorico, usePerfil } from '@/db/consultas'
import { apagarFicha, ativarFicha, salvarPerfil } from '@/db/repositorios'
import { dataCurta, hojeISO } from '@/dominio/datas'
import { fmtInteiro, fmtPeso } from '@/dominio/formatos'
import { saldoDaLoja, visualValido } from '@/dominio/loja'
import { calcularMascote, estadoDoXp, LIMITES, NOMES_ESTAGIO } from '@/dominio/mascote'
import { baixarModelo, type TipoModelo } from '@/importacao/baixarModelo'
import { abrirLink, LINKS } from '@/lib/links'
import { VERSAO } from '@/lib/versao'
import { esquemaPerfil, EXPERIENCIAS, OBJETIVOS } from '@/lib/perfil'
import { useAgora } from '@/lib/useAgora'
import { cn } from '@/lib/utils'
import { salvarECompartilhar } from '@/nativo/arquivos'
import { sincronizarAgora } from '@/nuvem/motor'
import { useUi, type Tema } from '@/store/ui'
import type { Ficha, OrigemFicha, Perfil as TipoPerfil } from '@/tipos'

const ORIGENS: Record<OrigemFicha, string> = {
  modelo: 'Modelo do Bora',
  sintaxe: 'Sintaxe',
  livre: 'PDF livre',
  manual: 'Montada na mão',
  exemplo: 'Ficha de exemplo',
  pronta: 'Ficha pronta',
  amigo: 'Recebida de um amigo',
}

const TEMAS: { valor: Tema; rotulo: string; icone: LucideIcon }[] = [
  { valor: 'sistema', rotulo: 'Sistema', icone: Laptop },
  { valor: 'claro', rotulo: 'Claro', icone: Sun },
  { valor: 'escuro', rotulo: 'Escuro', icone: Moon },
]

export default function Perfil() {
  const perfil = usePerfil()
  const ficha = useFichaAtiva()
  const historico = useHistorico()
  const instante = useAgora()
  const [editando, setEditando] = useState(false)
  const [evolucao, setEvolucao] = useState(false)
  const navigate = useNavigate()

  const missoes = useMissoes()
  const mascote = useMemo(
    () =>
      calcularMascote({
        sessoes: historico?.sessoes ?? [],
        series: historico?.series ?? [],
        diasPorSemana: perfil?.diasPorSemana ?? 3,
        treinos: ficha?.treinos ?? [],
        trocas: perfil?.trocasDeDia,
        agora: instante,
        missoes: missoes?.recompensas,
      }),
    [historico, perfil?.diasPorSemana, ficha, instante, missoes, perfil?.trocasDeDia],
  )
  const estreia = useEstreiaHumor(historico ? mascote.humor : 'feliz')
  const conquistadas = useMedalhas()?.filter((m) => m.conquistada).length

  if (!perfil || !historico) return <main className="min-h-dvh bg-background" aria-busy="true" />
  const faixa = estadoDoXp(mascote.xp)
  const moedas = saldoDaLoja(
    historico.sessoes,
    perfil.diasPorSemana,
    perfil.compras,
    missoes?.recompensas,
  )

  const visual = visualValido(perfil.visual, perfil.compras)
  const capi = (
    <Capi
      estagio={mascote.estagio}
      humor={mascote.humor}
      estreia={estreia}
      tamanho={temCenario(visual.cenario) ? 168 : 96}
      nome={perfil.nomeMascote}
      itens={visual}
      className={temCenario(visual.cenario) ? 'relative' : '-my-2 shrink-0'}
    />
  )

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pt-[max(20px,env(safe-area-inset-top))] pb-28">
      <h1 className="mb-3 text-title">Perfil</h1>
      <CartaoConta />

      <section
        className="cartao mt-3 flex flex-col gap-3 overflow-hidden p-4"
        aria-labelledby="titulo-mascote"
      >
        {temCenario(visual.cenario) && (
          <Cena id={visual.cenario} className="-mx-4 -mt-4 h-[200px]">
            {capi}
          </Cena>
        )}
        <div className="flex items-center gap-3">
          {!temCenario(visual.cenario) && capi}
          <div className="min-w-0 flex-1">
            <h2 id="titulo-mascote" className="truncate text-heading">
              {perfil.nomeMascote}
            </h2>
            <p className="text-label text-muted-foreground">
              Nível {mascote.estagio} — {mascote.nomeEstagio} · {fmtInteiro(mascote.xp)} XP
            </p>
            <p className="tabular mt-0.5 flex items-center gap-1 text-label font-semibold">
              <Coins className="size-4 text-recorde" aria-hidden />
              {fmtInteiro(moedas)} {moedas === 1 ? 'moeda' : 'moedas'}
            </p>
          </div>
        </div>
        <BarraXp atual={faixa.xpNoEstagio} total={faixa.tamanhoEstagio} />
        <div className="flex flex-col gap-2">
          <Button variant="secondary" onClick={() => setEvolucao(true)}>
            <Sparkles aria-hidden /> Ver todas as formas
          </Button>
          <Button variant="secondary" onClick={() => navigate('/loja')}>
            <ShoppingBag aria-hidden /> Loja
          </Button>
        </div>
      </section>

      <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        transition={molaSuave}
        onClick={() => navigate('/medalhas')}
        className="cartao mt-3 flex w-full items-center gap-3 p-4 text-left"
      >
        <MedalhaIcone nivel="ouro" conquistada={!!conquistadas} tamanho={44} />
        <span className="min-w-0 flex-1">
          <span className="block text-heading">Medalhas</span>
          <span className="block text-label text-muted-foreground">
            {conquistadas ?? 0} de {MEDALHAS.length}
          </span>
        </span>
        <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
      </motion.button>

      <Secao titulo="Seus dados" acao={{ rotulo: 'Editar', aoClicar: () => setEditando(true) }}>
        <Dado rotulo="Nome" valor={perfil.nome} />
        <Dado
          rotulo="Nascimento"
          valor={perfil.nascimento ? perfil.nascimento.split('-').reverse().join('/') : '—'}
        />
        <Dado rotulo="Altura" valor={`${perfil.alturaCm} cm`} />
        <Dado
          rotulo="Meta de peso"
          valor={perfil.pesoMetaKg !== null ? fmtPeso(perfil.pesoMetaKg) : '—'}
        />
        <Dado
          rotulo="Objetivo"
          valor={OBJETIVOS.find((o) => o.valor === perfil.objetivo)?.titulo ?? '—'}
        />
        <Dado rotulo="Meta semanal" valor={`${perfil.diasPorSemana} dias por semana`} />
        <Dado
          rotulo="Experiência"
          valor={EXPERIENCIAS.find((e) => e.valor === perfil.experiencia)?.titulo ?? '—'}
        />
        <Dado rotulo="Nome da mascote" valor={perfil.nomeMascote} />
      </Secao>

      <SecaoFicha temFicha={!!ficha} />
      <CartaoAcademias perfil={perfil} />
      <CartaoRegistroRapido />
      <CartaoTreino />
      <CartaoLembretes />
      <CartaoSaude />
      <SecaoTema />
      <SecaoBackup />
      <CartaoAtualizacao />
      <SecaoSobre />

      <footer className="mt-6 flex flex-col items-center gap-1 pb-2 text-center">
        <p className="text-label font-semibold">Bora</p>
        <p className="text-micro text-muted-foreground">Versão {VERSAO}</p>
        <p className="max-w-xs text-micro text-muted-foreground">
          Seus treinos ficam no celular e numa cópia na nuvem, ligada à sua conta. Só você tem
          acesso.
        </p>
      </footer>

      <FolhaDados aberta={editando} perfil={perfil} aoFechar={() => setEditando(false)} />
      <FolhaEvolucao
        aberta={evolucao}
        estagio={mascote.estagio}
        xp={mascote.xp}
        nome={perfil.nomeMascote}
        aoFechar={() => setEvolucao(false)}
        aoVerMedalhas={() => {
          setEvolucao(false)
          navigate('/medalhas')
        }}
      />
    </main>
  )
}

function Secao({
  titulo,
  acao,
  children,
}: {
  titulo: string
  acao?: { rotulo: string; aoClicar: () => void }
  children: ReactNode
}) {
  const id = `secao-${titulo.toLowerCase().replace(/\s+/g, '-')}`
  return (
    <section className="cartao mt-3 flex flex-col p-1.5" aria-labelledby={id}>
      <div className="flex min-h-12 items-center gap-2 px-2.5">
        <h2 id={id} className="flex-1 text-heading">
          {titulo}
        </h2>
        {acao && (
          <Button variant="ghost" size="sm" className="text-accent-text" onClick={acao.aoClicar}>
            <PencilLine aria-hidden /> {acao.rotulo}
          </Button>
        )}
      </div>
      <ul className="flex flex-col">{children}</ul>
    </section>
  )
}

function Dado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <li className="flex min-h-12 items-center gap-3 border-t border-border px-2.5 py-2">
      <span className="text-label text-muted-foreground">{rotulo}</span>
      <span className="min-w-0 flex-1 truncate text-right text-body">{valor}</span>
    </li>
  )
}

function Acao({
  icone: Icone,
  rotulo,
  aoClicar,
  perigo,
  desabilitado,
  externo,
}: {
  icone: LucideIcon
  rotulo: string
  aoClicar: () => void
  perigo?: boolean
  desabilitado?: boolean
  externo?: boolean
}) {
  return (
    <li className="border-t border-border">
      <button
        type="button"
        onClick={aoClicar}
        disabled={desabilitado}
        className={cn(
          'flex min-h-12 w-full items-center gap-3 px-2.5 py-2 text-left text-body disabled:opacity-50',
          perigo && 'text-perigo',
        )}
      >
        <Icone className={cn('size-5', !perigo && 'text-accent-text')} aria-hidden />
        <span className="flex-1">{rotulo}</span>
        {externo ? (
          <ExternalLink className="size-4 text-muted-foreground" aria-hidden />
        ) : (
          <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
        )}
      </button>
    </li>
  )
}

type DadosPerfil = z.infer<typeof esquemaPerfil>

function FolhaDados({
  aberta,
  perfil,
  aoFechar,
}: {
  aberta: boolean
  perfil: TipoPerfil
  aoFechar: () => void
}) {
  return (
    <Folha aberta={aberta} aoFechar={aoFechar} titulo="Seus dados">
      {aberta && <FormularioDados perfil={perfil} aoFechar={aoFechar} />}
    </Folha>
  )
}

function FormularioDados({ perfil, aoFechar }: { perfil: TipoPerfil; aoFechar: () => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DadosPerfil>({
    resolver: zodResolver(esquemaPerfil),
    defaultValues: {
      nome: perfil.nome,
      nascimento: perfil.nascimento ?? '',
      alturaCm: perfil.alturaCm,
      pesoMetaKg: perfil.pesoMetaKg,
      objetivo: perfil.objetivo,
      diasPorSemana: perfil.diasPorSemana,
      experiencia: perfil.experiencia,
      nomeMascote: perfil.nomeMascote,
    },
  })

  async function salvar(d: DadosPerfil) {
    await salvarPerfil({
      ...perfil,
      nome: d.nome.trim(),
      nascimento: d.nascimento || null,
      alturaCm: d.alturaCm,
      pesoMetaKg: d.pesoMetaKg,
      objetivo: d.objetivo,
      diasPorSemana: d.diasPorSemana,
      experiencia: d.experiencia,
      nomeMascote: d.nomeMascote.trim(),
    })
    toast.success('Dados salvos')
    aoFechar()
  }

  const campo = 'h-12 rounded-campo text-body'
  const seletor =
    'h-12 w-full rounded-campo border border-input bg-card px-3 text-body outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

  return (
    <form className="flex flex-col gap-3 pb-2" noValidate onSubmit={handleSubmit(salvar)}>
      <Campo rotulo="Nome" erro={errors.nome?.message}>
        <Input {...register('nome')} maxLength={40} autoComplete="given-name" className={campo} />
      </Campo>
      <Campo rotulo="Nascimento" erro={errors.nascimento?.message}>
        <Input type="date" max={hojeISO()} {...register('nascimento')} className={campo} />
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Altura (cm)" erro={errors.alturaCm?.message}>
          <Input
            inputMode="numeric"
            {...register('alturaCm', { setValueAs: (v) => (v === '' ? NaN : Number(v)) })}
            className={campo}
          />
        </Campo>
        <Campo rotulo="Meta de peso (kg)" erro={errors.pesoMetaKg?.message}>
          <Input
            inputMode="decimal"
            placeholder="Opcional"
            {...register('pesoMetaKg', {
              setValueAs: (v) =>
                v === '' || v === null ? null : Number(String(v).replace(',', '.')),
            })}
            className={campo}
          />
        </Campo>
      </div>
      <Campo rotulo="Objetivo" erro={errors.objetivo?.message}>
        <select {...register('objetivo')} className={seletor}>
          {OBJETIVOS.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.titulo}
            </option>
          ))}
        </select>
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Dias por semana">
          <select {...register('diasPorSemana', { valueAsNumber: true })} className={seletor}>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="Experiência">
          <select {...register('experiencia')} className={seletor}>
            {EXPERIENCIAS.map((e) => (
              <option key={e.valor} value={e.valor}>
                {e.titulo}
              </option>
            ))}
          </select>
        </Campo>
      </div>
      <Campo rotulo="Nome da mascote" erro={errors.nomeMascote?.message}>
        <Input {...register('nomeMascote')} maxLength={20} className={campo} />
      </Campo>
      <Button type="submit" disabled={isSubmitting}>
        Salvar
      </Button>
    </form>
  )
}

function Campo({ rotulo, erro, children }: { rotulo: string; erro?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-label">{rotulo}</span>
      {children}
      {erro && <span className="text-label text-perigo">{erro}</span>}
    </label>
  )
}

function FolhaEvolucao({
  aberta,
  estagio,
  xp,
  nome,
  aoFechar,
  aoVerMedalhas,
}: {
  aberta: boolean
  estagio: number
  xp: number
  nome: string
  aoFechar: () => void
  aoVerMedalhas: () => void
}) {
  return (
    <Folha
      aberta={aberta}
      aoFechar={aoFechar}
      titulo={`Evolução de ${nome}`}
      descricao={`${fmtInteiro(xp)} XP até agora`}
    >
      <ol className="grid grid-cols-2 gap-2 pb-2">
        {NOMES_ESTAGIO.map((nomeEstagio, i) => {
          const alcancado = i <= estagio
          return (
            <li
              key={nomeEstagio}
              className={cn(
                'flex flex-col items-center gap-1 rounded-campo bg-card-2 px-2 pt-1 pb-3 text-center',
                i === estagio && 'ring-2 ring-primary',
              )}
              aria-label={`Nível ${i}, ${nomeEstagio}: ${alcancado ? 'alcançado' : `faltam ${fmtInteiro(LIMITES[i] - xp)} XP`}`}
            >
              <div className="relative">
                <Capi estagio={i} humor="feliz" tamanho={112} />
                {!alcancado && (
                  <span className="absolute top-1 right-0 flex size-7 items-center justify-center rounded-full bg-card text-muted-foreground shadow-sm">
                    <Lock className="size-3.5" aria-hidden />
                  </span>
                )}
              </div>
              <span className="text-label font-semibold">
                Nível {i} · {nomeEstagio}
              </span>
              <span className="tabular text-micro text-muted-foreground">
                {alcancado
                  ? i === estagio
                    ? 'Agora'
                    : 'Alcançado'
                  : `Faltam ${fmtInteiro(LIMITES[i] - xp)} XP`}
              </span>
            </li>
          )
        })}
      </ol>
      <Button variant="secondary" className="mt-2 mb-2 w-full" onClick={aoVerMedalhas}>
        Ver medalhas
      </Button>
    </Folha>
  )
}

function SecaoFicha({ temFicha }: { temFicha: boolean }) {
  const navigate = useNavigate()
  const fichas = useFichas()
  const [gerando, setGerando] = useState<TipoModelo | null>(null)
  const [apagando, setApagando] = useState<Ficha | null>(null)
  const [mandando, setMandando] = useState<Ficha | null>(null)
  const ativa = fichas?.find((f) => f.ativa)
  const antigas = (fichas ?? []).filter((f) => !f.ativa)

  async function baixar(tipo: TipoModelo) {
    setGerando(tipo)
    try {
      const r = await baixarModelo(tipo)
      toast.success(r === 'baixado' ? 'Arquivo salvo' : 'Salvo na pasta Documentos/Bora')
    } catch {
      toast.error('Não deu para gerar o arquivo. Tente de novo.')
    } finally {
      setGerando(null)
    }
  }

  return (
    <>
      <Secao titulo="Ficha">
        <Acao icone={ClipboardList} rotulo="Ver ficha atual" aoClicar={() => navigate('/ficha')} />
        {temFicha && (
          <Acao
            icone={PencilLine}
            rotulo="Editar ficha"
            aoClicar={() => navigate('/ficha/editar')}
          />
        )}
        {ativa && <Acao icone={Send} rotulo="Mandar ficha" aoClicar={() => setMandando(ativa)} />}
        <Acao
          icone={FileText}
          rotulo="Relatório para o treinador"
          aoClicar={() => navigate('/relatorio')}
        />
        <Acao
          icone={Sparkles}
          rotulo="Ver fichas prontas"
          aoClicar={() => navigate('/fichas-prontas')}
        />
        <Acao icone={FileUp} rotulo="Importar nova ficha" aoClicar={() => navigate('/importar')} />
        <Acao
          icone={FileDown}
          rotulo="Baixar modelo"
          desabilitado={gerando !== null}
          aoClicar={() => void baixar('branco')}
        />
        <Acao
          icone={FileDown}
          rotulo="Baixar exemplo"
          desabilitado={gerando !== null}
          aoClicar={() => void baixar('exemplo')}
        />
      </Secao>

      {antigas.length > 0 && (
        <section className="cartao mt-3 flex flex-col p-1.5" aria-labelledby="titulo-historico">
          <h2 id="titulo-historico" className="px-2.5 pt-2 pb-1 text-heading">
            Fichas anteriores
          </h2>
          <ul>
            {antigas.map((f) => (
              <li key={f.id} className="border-t border-border py-2 pl-2.5">
                <p className="truncate text-body font-semibold">{f.nome}</p>
                <p className="text-label text-muted-foreground">
                  {ORIGENS[f.origem]} · desde {dataCurta(f.inicio)}
                </p>
                <div className="-ml-3 flex items-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="px-3 text-accent-text"
                    aria-label={`Reativar ${f.nome}`}
                    onClick={() =>
                      void ativarFicha(f.id).then(() => toast.success(`${f.nome} reativada`))
                    }
                  >
                    <RotateCcw aria-hidden /> Reativar
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="px-3 text-accent-text"
                    aria-label={`Mandar ficha ${f.nome}`}
                    onClick={() => setMandando(f)}
                  >
                    <Send aria-hidden /> Mandar ficha
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="ml-auto"
                    aria-label={`Apagar ${f.nome}`}
                    onClick={() => setApagando(f)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <FolhaMandarFicha ficha={mandando} aoFechar={() => setMandando(null)} />

      <Confirmar
        aberto={apagando !== null}
        aoFechar={() => setApagando(null)}
        aoConfirmar={() =>
          apagando && void apagarFicha(apagando.id).then(() => toast('Ficha apagada'))
        }
        titulo="Apagar esta ficha?"
        descricao="Os treinos já registrados continuam no histórico."
        confirmar="Apagar"
        perigo
      />
    </>
  )
}

function SecaoTema() {
  const tema = useUi((s) => s.tema)
  const definirTema = useUi((s) => s.definirTema)
  return (
    <section className="cartao mt-3 flex flex-col gap-2 p-3" aria-labelledby="titulo-tema">
      <h2 id="titulo-tema" className="px-1 text-heading">
        Tema
      </h2>
      <div
        role="radiogroup"
        aria-labelledby="titulo-tema"
        className="grid h-12 grid-cols-3 gap-1 rounded-botao bg-card-2 p-1"
      >
        {TEMAS.map(({ valor, rotulo, icone: Icone }) => (
          <button
            key={valor}
            type="button"
            role="radio"
            aria-checked={tema === valor}
            onClick={() => definirTema(valor)}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-campo text-label transition-colors',
              tema === valor
                ? 'bg-card font-semibold text-foreground shadow-sm'
                : 'text-muted-foreground',
            )}
          >
            <Icone className="size-4" aria-hidden /> {rotulo}
          </button>
        ))}
      </div>
    </section>
  )
}

function SecaoSobre() {
  function abrir(url: string) {
    abrirLink(url).catch(() => toast.error('Não deu para abrir a página.'))
  }
  return (
    <Secao titulo="Sobre">
      <Acao
        externo
        icone={ShieldCheck}
        rotulo="Política de privacidade"
        aoClicar={() => abrir(LINKS.privacidade)}
      />
      <Acao externo icone={FileText} rotulo="Termos de uso" aoClicar={() => abrir(LINKS.termos)} />
      <Acao
        externo
        icone={UserX}
        rotulo="Excluir conta pelo site"
        aoClicar={() => abrir(LINKS.excluirConta)}
      />
    </Secao>
  )
}

function SecaoBackup() {
  const navigate = useNavigate()
  const entrada = useRef<HTMLInputElement>(null)
  const [pendente, setPendente] = useState<unknown>(null)
  const [ocupado, setOcupado] = useState(false)

  async function exportar() {
    setOcupado(true)
    try {
      const dados = await exportarBackup()
      const bytes = new TextEncoder().encode(JSON.stringify(dados, null, 2))
      const r = await salvarECompartilhar(
        `bora-backup-${hojeISO()}.json`,
        bytes,
        'application/json',
        'Backup do Bora',
      )
      toast.success(r === 'baixado' ? 'Backup salvo' : 'Backup salvo em Documentos/Bora')
    } catch {
      toast.error('Não deu para exportar o backup.')
    } finally {
      setOcupado(false)
    }
  }

  async function escolher(arquivo: File) {
    try {
      const json: unknown = JSON.parse(await arquivo.text())
      if (!esquemaBackup.safeParse(json).success) throw new Error()
      setPendente(json)
    } catch {
      toast.error('Esse arquivo não é um backup do Bora.')
    }
  }

  async function importar() {
    try {
      await importarBackup(pendente)
      void sincronizarAgora()
      toast.success('Backup importado')
      navigate('/', { replace: true })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não deu para importar o backup.')
    } finally {
      setPendente(null)
    }
  }

  return (
    <>
      <Secao titulo="Backup">
        <Acao
          icone={Download}
          rotulo="Exportar backup"
          desabilitado={ocupado}
          aoClicar={() => void exportar()}
        />
        <Acao icone={Upload} rotulo="Importar backup" aoClicar={() => entrada.current?.click()} />
      </Secao>
      <input
        ref={entrada}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-label="Arquivo de backup"
        onChange={(e) => {
          const arquivo = e.target.files?.[0]
          e.target.value = ''
          if (arquivo) void escolher(arquivo)
        }}
      />
      <Confirmar
        aberto={pendente !== null}
        aoFechar={() => setPendente(null)}
        aoConfirmar={() => void importar()}
        titulo="Importar este backup?"
        descricao="Isso substitui os dados desta conta em todos os celulares."
        confirmar="Substituir"
        perigo
      />
    </>
  )
}
