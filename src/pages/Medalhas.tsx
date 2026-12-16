import { motion } from 'motion/react'
import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { molaSuave } from '@/app/movimento'
import { useMedalhas, useMissoes } from '@/app/useMissoes'
import { Capi } from '@/components/capi/Capi'
import { Cena } from '@/components/capi/cenarios'
import { MedalhaIcone, NOMES_NIVEL } from '@/components/motivacao/MedalhaIcone'
import { Folha } from '@/components/shared/Folha'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { useFichaAtiva, useHistorico, usePerfil } from '@/db/consultas'
import { fmtInteiro } from '@/dominio/formatos'
import { itemDaMedalha, nomeComTipo } from '@/dominio/loja'
import { calcularMascote } from '@/dominio/mascote'
import {
  GRUPOS_MEDALHA,
  MEDALHAS,
  medalhaPorId,
  type EstadoMedalha,
  type Medalha,
} from '@/dominio/medalhas'
import { useAgora } from '@/lib/useAgora'

function dataCompleta(data: string): string {
  return data.split('-').reverse().join('/')
}

function progresso(m: Medalha, e: EstadoMedalha): string {
  if (m.id === 'tonelada' || m.id === 'dez-toneladas') {
    return `${fmtInteiro(e.atual)}/${fmtInteiro(e.alvo)} kg`
  }
  if (m.id === 'cardio-300') return `${fmtInteiro(e.atual)}/${fmtInteiro(e.alvo)} min`
  if (m.id === 'forte' || m.id === 'tita') return `${fmtInteiro(e.atual)}/${fmtInteiro(e.alvo)} XP`
  return `${fmtInteiro(e.atual)}/${fmtInteiro(e.alvo)}`
}

function conquista(e: EstadoMedalha): string {
  return e.conquistadaEm ? `Conquistada em ${dataCompleta(e.conquistadaEm)}` : 'Conquistada'
}

export default function Medalhas() {
  const navigate = useNavigate()
  const [busca, setBusca] = useSearchParams()
  const estados = useMedalhas()
  const perfil = usePerfil()
  const historico = useHistorico()
  const ficha = useFichaAtiva()
  const missoes = useMissoes()
  const instante = useAgora()

  const estagio = useMemo(
    () =>
      calcularMascote({
        sessoes: historico?.sessoes ?? [],
        series: historico?.series ?? [],
        diasPorSemana: perfil?.diasPorSemana ?? 3,
        treinos: ficha?.treinos ?? [],
        trocas: perfil?.trocasDeDia,
        agora: instante,
        missoes: missoes?.recompensas,
      }).estagio,
    [historico, perfil?.diasPorSemana, ficha, instante, missoes, perfil?.trocasDeDia],
  )

  const voltar = () => (history.length > 1 ? navigate(-1) : navigate('/perfil'))
  const aberta = medalhaPorId(busca.get('m') ?? '')
  const abrir = (id: string | null) =>
    setBusca(id ? { m: id } : {}, { replace: true, preventScrollReset: true })

  if (!estados || !perfil) return <main className="min-h-dvh bg-background" aria-busy="true" />
  const porId = new Map(estados.map((e) => [e.id, e]))
  const total = estados.filter((e) => e.conquistada).length
  const estadoAberto = aberta ? porId.get(aberta.id) : undefined
  const item = aberta ? itemDaMedalha(aberta.id) : undefined

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-16">
      <TopoPilha titulo="Medalhas" subtitulo={`${total} de ${MEDALHAS.length}`} aoVoltar={voltar} />

      <div className="mt-2 flex flex-col gap-5">
        {GRUPOS_MEDALHA.map((grupo, i) => (
          <section key={grupo} aria-labelledby={`grupo-medalha-${i}`}>
            <h2 id={`grupo-medalha-${i}`} className="mb-2 text-label text-muted-foreground">
              {grupo}
            </h2>
            <ul className="grid grid-cols-3 gap-2">
              {MEDALHAS.filter((m) => m.grupo === grupo).map((m) => {
                const e = porId.get(m.id)!
                return (
                  <li key={m.id}>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={molaSuave}
                      onClick={() => abrir(m.id)}
                      className="flex h-full min-h-36 w-full flex-col items-center gap-1.5 rounded-campo bg-card px-1.5 pt-3 pb-2.5 text-center"
                      aria-label={`${m.nome}, ${NOMES_NIVEL[m.nivel]}: ${
                        e.conquistada ? conquista(e).toLowerCase() : `${progresso(m, e)}, bloqueada`
                      }`}
                    >
                      <MedalhaIcone nivel={m.nivel} conquistada={e.conquistada} tamanho={52} />
                      <span className="text-label leading-tight font-semibold text-balance">
                        {m.nome}
                      </span>
                      <span className="tabular mt-auto text-micro text-muted-foreground">
                        {e.conquistadaEm
                          ? dataCompleta(e.conquistadaEm)
                          : e.conquistada
                            ? 'Conquistada'
                            : progresso(m, e)}
                      </span>
                    </motion.button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>

      <Folha
        aberta={!!aberta}
        aoFechar={() => abrir(null)}
        titulo={aberta?.nome ?? ''}
        descricao={aberta ? `Medalha de ${NOMES_NIVEL[aberta.nivel].toLowerCase()}` : undefined}
      >
        {aberta && estadoAberto && (
          <div className="flex flex-col gap-4 pb-4">
            <div className="flex items-center gap-4">
              <MedalhaIcone
                nivel={aberta.nivel}
                conquistada={estadoAberto.conquistada}
                tamanho={72}
              />
              <div className="min-w-0">
                <p className="text-body">{aberta.condicao}</p>
                <p className="mt-1 text-label text-muted-foreground">
                  {estadoAberto.conquistada ? conquista(estadoAberto) : 'Ainda não conquistada'}
                </p>
              </div>
            </div>
            <div>
              <div
                className="h-2 overflow-hidden rounded-full bg-xp-trilho"
                role="progressbar"
                aria-label={`Progresso de ${aberta.nome}`}
                aria-valuemin={0}
                aria-valuemax={estadoAberto.alvo}
                aria-valuenow={estadoAberto.atual}
              >
                <div
                  className="h-full w-full origin-left rounded-full bg-primary"
                  style={{
                    transform: `scaleX(${Math.min(1, estadoAberto.atual / estadoAberto.alvo)})`,
                  }}
                />
              </div>
              <p className="tabular mt-1.5 text-label text-muted-foreground">
                {progresso(aberta, estadoAberto)}
              </p>
            </div>
            {item && (
              <div className="flex items-center gap-3 rounded-campo bg-card-2 p-3">
                {item.encaixe === 'cenario' ? (
                  <Cena id={item.id} className="h-24 w-36 shrink-0 rounded-campo">
                    <Capi
                      estagio={estagio}
                      humor="feliz"
                      tamanho={80}
                      nome={perfil.nomeMascote}
                      className="relative"
                    />
                  </Cena>
                ) : (
                  <Capi
                    estagio={estagio}
                    humor="feliz"
                    tamanho={88}
                    nome={perfil.nomeMascote}
                    itens={{ [item.encaixe]: item.id }}
                    className="-my-2 shrink-0"
                  />
                )}
                <p className="text-body">
                  {estadoAberto.conquistada ? 'Desbloqueou: ' : 'Desbloqueia: '}
                  <span className="font-semibold">{nomeComTipo(item)}</span>
                </p>
              </div>
            )}
          </div>
        )}
      </Folha>
    </main>
  )
}
