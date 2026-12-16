import { Plus, Scale, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Linha } from '@/components/graficos/Linha'
import { COR } from '@/components/graficos/tema'
import { useSaudeLigada } from '@/app/useSaude'
import { CartaoFotos } from '@/components/fotos/CartaoFotos'
import { CartaoNumero } from '@/components/shared/CartaoNumero'
import { CartaoPassos } from '@/components/shared/CartaoPassos'
import { Confirmar } from '@/components/shared/Confirmar'
import { FolhaPesagem } from '@/components/shared/FolhaPesagem'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Vazio } from '@/components/shared/Vazio'
import { Button } from '@/components/ui/button'
import { usePerfil, usePesagens } from '@/db/consultas'
import { apagarPesagem, salvarPesagem } from '@/db/repositorios'
import {
  faixaImc,
  faltaMeta,
  imc,
  mediaMovel,
  pesoAtual,
  variacao30,
  variacaoTotal,
} from '@/dominio/corpo'
import { dataPorExtenso, hojeISO } from '@/dominio/datas'
import { fmtPeso, fmtVariacao, numeroPeso } from '@/dominio/formatos'
import { doHealthConnect } from '@/dominio/saude'
import { useAgora } from '@/lib/useAgora'
import { useSaude } from '@/store/saude'
import type { DataISO, Perfil, Pesagem } from '@/tipos'

export default function Corpo() {
  const perfil = usePerfil()
  const hoje = hojeISO(useAgora())
  const navigate = useNavigate()
  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-10">
      <TopoPilha
        titulo="Corpo"
        aoVoltar={() => (history.length > 1 ? navigate(-1) : navigate('/'))}
      />
      <div className="mt-2">{perfil && <PainelCorpo perfil={perfil} hoje={hoje} />}</div>
    </main>
  )
}

export function PainelCorpo({ perfil, hoje }: { perfil: Perfil; hoje: DataISO }) {
  const pesagens = usePesagens()
  const temPassos = useSaude((s) => s.permissao.passos)
  const saudeLigada = useSaudeLigada()
  const [editando, setEditando] = useState<Pesagem | null>(null)
  const [registrando, setRegistrando] = useState(false)
  const [apagando, setApagando] = useState<Pesagem | null>(null)

  const dados = useMemo(() => {
    const lista = pesagens ?? []
    const atual = pesoAtual(lista)
    return {
      pontos: mediaMovel(lista).map((p) => ({ data: p.data, peso: p.pesoKg, media: p.media })),
      atual,
      total: variacaoTotal(lista),
      trinta: variacao30(lista, hoje),
      imc: atual !== null ? imc(atual, perfil.alturaCm) : null,
      falta: atual !== null ? faltaMeta(atual, perfil.pesoMetaKg) : null,
    }
  }, [pesagens, hoje, perfil])

  if (!pesagens) return null

  const variacao = (v: number | null) => (v === null ? '–' : `${fmtVariacao(v)} kg`)

  async function apagar(p: Pesagem) {
    await apagarPesagem(p.id)
    toast('Pesagem apagada', {
      action: { label: 'Desfazer', onClick: () => void salvarPesagem(p) },
    })
  }

  return (
    <div className="flex flex-col gap-3">
      {pesagens.length ? (
        <>
          <section className="grid grid-cols-2 gap-2" aria-label="Resumo do corpo">
            <CartaoNumero
              rotulo="Peso atual"
              valor={dados.atual === null ? '–' : numeroPeso(dados.atual)}
              unidade="kg"
            />
            <CartaoNumero rotulo="Variação total" valor={variacao(dados.total)} />
            <CartaoNumero rotulo="Variação em 30 dias" valor={variacao(dados.trinta)} />
            <CartaoNumero
              rotulo={dados.imc === null ? 'IMC' : `IMC · ${faixaImc(dados.imc)}`}
              valor={dados.imc === null ? '–' : numeroPeso(dados.imc)}
            />
            {dados.falta !== null && perfil.pesoMetaKg !== null && (
              <CartaoNumero
                className="col-span-2"
                rotulo={`Meta de ${fmtPeso(perfil.pesoMetaKg)}`}
                valor={
                  Math.abs(dados.falta) < 0.05
                    ? 'Meta alcançada'
                    : `Faltam ${fmtPeso(Math.abs(dados.falta))}`
                }
                destaque={Math.abs(dados.falta) < 0.05 ? 'sucesso' : undefined}
              />
            )}
          </section>

          <section className="cartao flex flex-col gap-2 p-3" aria-labelledby="titulo-peso">
            <h2 id="titulo-peso" className="px-1 text-heading">
              Peso
            </h2>
            <Linha
              titulo="Peso corporal com média móvel de 7 dias"
              dados={dados.pontos}
              series={[
                { chave: 'media', nome: 'Média de 7 dias', cor: COR.serie1, pontos: false },
                { chave: 'peso', nome: 'Pesagem', cor: COR.serie2, linha: false, pontos: true },
              ]}
              formatar={(v) => numeroPeso(v)}
              meta={
                perfil.pesoMetaKg !== null
                  ? { valor: perfil.pesoMetaKg, rotulo: `Meta ${numeroPeso(perfil.pesoMetaKg)}` }
                  : null
              }
            />
          </section>
        </>
      ) : (
        <section className="cartao">
          <Vazio
            titulo="Nenhuma pesagem ainda"
            texto="Registre seu peso para ver o gráfico com a média de 7 dias."
            icone={<Scale className="size-8" aria-hidden />}
          />
        </section>
      )}

      <Button onClick={() => setRegistrando(true)}>
        <Plus aria-hidden /> Registrar peso
      </Button>

      {saudeLigada && temPassos && <CartaoPassos hoje={hoje} />}

      {pesagens.length > 0 && (
        <section className="cartao flex flex-col p-1.5" aria-labelledby="titulo-pesagens">
          <h2 id="titulo-pesagens" className="px-2.5 pt-2 pb-1 text-heading">
            Pesagens
          </h2>
          <ul className="flex flex-col">
            {[...pesagens].reverse().map((p) => (
              <li key={p.id} className="flex items-center border-t border-border">
                <button
                  type="button"
                  onClick={() => setEditando(p)}
                  className="min-h-14 min-w-0 flex-1 px-2.5 py-2 text-left"
                >
                  <span className="tabular block text-body font-semibold">
                    {fmtPeso(p.pesoKg)}
                    {p.cinturaCm !== null && (
                      <span className="font-normal text-muted-foreground">
                        {' '}
                        · cintura {numeroPeso(p.cinturaCm)} cm
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-label text-muted-foreground">
                    {dataPorExtenso(p.data)}
                    {p.nota ? ` · ${p.nota}` : ''}
                  </span>
                  {doHealthConnect(p) && (
                    <span className="mt-1 inline-block rounded-full bg-card-2 px-2 py-0.5 text-micro text-muted-foreground">
                      Health Connect
                    </span>
                  )}
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Apagar pesagem de ${dataPorExtenso(p.data)}`}
                  onClick={() => setApagando(p)}
                >
                  <Trash2 aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <CartaoFotos hoje={hoje} />

      <FolhaPesagem
        aberta={registrando || editando !== null}
        hoje={hoje}
        pesagem={editando}
        aoFechar={() => {
          setRegistrando(false)
          setEditando(null)
        }}
      />
      <Confirmar
        aberto={apagando !== null}
        aoFechar={() => setApagando(null)}
        aoConfirmar={() => apagando && void apagar(apagando)}
        titulo="Apagar esta pesagem?"
        descricao={
          apagando ? `${fmtPeso(apagando.pesoKg)} em ${dataPorExtenso(apagando.data)}` : undefined
        }
        confirmar="Apagar"
        perigo
      />
    </div>
  )
}
