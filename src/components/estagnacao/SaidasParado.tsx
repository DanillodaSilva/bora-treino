import { Feather, ListOrdered, Repeat2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FolhaTrocar } from '@/components/sessao/FolhaTrocar'
import { Confirmar } from '@/components/shared/Confirmar'
import { Folha } from '@/components/shared/Folha'
import { OpcaoMenu } from '@/components/shared/OpcaoMenu'
import { Button } from '@/components/ui/button'
import {
  comecarSemanaLeve,
  desfazerNaFicha,
  encerrarSemanaLeve,
  ignorarEstagnacao,
  mudarRepeticoes,
  trocarNaFicha,
} from '@/db/evolucao'
import { dataCurta, somarDias } from '@/dominio/datas'
import {
  cargaLeve,
  cargaParaRecomecar,
  DIAS_SEMANA_LEVE,
  faixaNova,
  seriesLeves,
  type Estagnado,
} from '@/dominio/estagnacao'
import { fmtCarga } from '@/dominio/formatos'
import { partesDaLinha } from '@/dominio/linhaDeCarga'
import { fmtNaUnidade } from '@/dominio/unidades'
import type { ConfigUnidade, DataISO, ExercicioPlano } from '@/tipos'

interface Props {
  plano: ExercicioPlano
  parado: Estagnado
  linha: string
  config: ConfigUnidade
  hoje: DataISO
  noTreino?: { aberta: boolean; aoFechar: () => void; aoTrocar: () => void }
}

type Passo = 'trocar' | 'repeticoes' | 'leve'

const avisar = (texto: string, desfazer: () => void) =>
  toast(texto, { duration: 5000, action: { label: 'Desfazer', onClick: desfazer } })

export function SaidasParado({ plano, parado, linha, config, hoje, noTreino }: Props) {
  const [passo, setPasso] = useState<Passo | null>(null)
  const [escolhido, setEscolhido] = useState<string | null>(null)
  const { chave, nome, repsMin, repsMax, incrementoKg } = plano
  const fmt = fmtNaUnidade(config.unidade)
  const divisor = config.unidade === 'placa' ? (config.kgPorPlaca ?? 1) : 1
  const atual = parado.cargaKg / divisor
  const faixa = faixaNova(nome, repsMax)
  const recomeco = faixa && cargaParaRecomecar(parado.recente, faixa.max, incrementoKg, config)
  const leve = cargaLeve(atual, config.unidade, incrementoKg) ?? atual

  function fechar() {
    setPasso(null)
    noTreino?.aoFechar()
  }

  async function agoraNao() {
    fechar()
    await ignorarEstagnacao(linha, hoje)
    avisar('Tudo bem. Volto a avisar em 4 semanas.', () => void ignorarEstagnacao(linha, null))
  }

  async function mudar() {
    if (!faixa || !recomeco) return
    fechar()
    const antigos = await mudarRepeticoes(plano, faixa, recomeco, partesDaLinha(linha).academiaId)
    avisar(
      `Ficha mudada: ${faixa.min} a ${faixa.max} repetições`,
      () => void desfazerNaFicha(antigos),
    )
  }

  async function comecarLeve() {
    fechar()
    await comecarSemanaLeve(chave)
    const ate = dataCurta(somarDias(hoje, DIAS_SEMANA_LEVE - 1))
    avisar(`Semana leve até ${ate}`, () => void encerrarSemanaLeve(chave))
  }

  async function trocar(novo: string) {
    const antigos = await trocarNaFicha(chave, novo)
    avisar(`Trocado por ${novo}`, () => void desfazerNaFicha(antigos))
  }

  const escolhas = (
    <>
      <p className="text-body text-muted-foreground">
        Seu melhor continua em {fmtCarga(parado.melhor)} de 1RM estimado. Isso é normal. Dá para
        tentar uma destas:
      </p>
      <ul className="-mx-3 flex flex-col">
        <OpcaoMenu
          icone={<Repeat2 aria-hidden />}
          texto="Trocar por um parecido"
          onClick={() => (noTreino ? noTreino.aoTrocar() : setPasso('trocar'))}
        />
        {faixa && (
          <OpcaoMenu
            icone={<ListOrdered aria-hidden />}
            texto="Mudar as repetições"
            onClick={() => setPasso('repeticoes')}
          />
        )}
        <OpcaoMenu
          icone={<Feather aria-hidden />}
          texto="Semana leve"
          onClick={() => setPasso('leve')}
        />
      </ul>
      <Button variant="ghost" onClick={() => void agoraNao()}>
        Agora não
      </Button>
    </>
  )

  return (
    <>
      {noTreino ? (
        <Folha
          aberta={noTreino.aberta && !passo}
          aoFechar={noTreino.aoFechar}
          titulo="Parado há 4 semanas"
          descricao={nome}
        >
          <div className="flex flex-col gap-2 pb-2">{escolhas}</div>
        </Folha>
      ) : (
        <section className="cartao flex flex-col gap-2 p-4 pb-2" aria-labelledby="titulo-parado">
          <h2 id="titulo-parado" className="text-heading">
            Parado há 4 semanas
          </h2>
          {escolhas}
        </section>
      )}

      <Folha
        aberta={passo === 'repeticoes'}
        aoFechar={() => setPasso(null)}
        titulo="Mudar as repetições"
        descricao={nome}
      >
        <div className="flex flex-col gap-4 pb-2">
          {faixa && recomeco && (
            <AntesDepois
              antes={`${repsMin && repsMin !== repsMax ? `${repsMin} a ` : ''}${repsMax} com ${fmt(atual)}`}
              depois={`${faixa.min} a ${faixa.max} com ${fmt(recomeco)}`}
            />
          )}
          <p className="text-body text-muted-foreground">
            {noTreino
              ? 'O treino de hoje continua como está. A mudança vale a partir do próximo.'
              : 'A carga de recomeço já aparece no próximo treino.'}
          </p>
          <Button onClick={() => void mudar()}>Mudar na ficha</Button>
        </div>
      </Folha>

      <Folha
        aberta={passo === 'leve'}
        aoFechar={() => setPasso(null)}
        titulo="Semana leve"
        descricao={nome}
      >
        <div className="flex flex-col gap-4 pb-2">
          <AntesDepois
            antes={`${plano.series} séries com ${fmt(atual)}`}
            depois={`${seriesLeves(plano.series)} séries com ${fmt(leve)}`}
          />
          <p className="text-body text-muted-foreground">
            Por 7 dias, só neste exercício: 10% menos carga e 1 série a menos. Depois volta ao
            normal.
            {noTreino && ' O treino de hoje continua como está.'}
          </p>
          <Button onClick={() => void comecarLeve()}>Começar semana leve</Button>
        </div>
      </Folha>

      {!noTreino && (
        <>
          <FolhaTrocar
            aberta={passo === 'trocar'}
            nome={nome}
            temFicha={false}
            aoFechar={() => setPasso(null)}
            aoEscolher={(novo) => {
              setPasso(null)
              setEscolhido(novo)
            }}
          />
          <Confirmar
            aberto={escolhido !== null}
            aoFechar={() => setEscolhido(null)}
            aoConfirmar={() => escolhido && void trocar(escolhido)}
            titulo={`Trocar ${nome} por ${escolhido} na ficha?`}
            descricao="O que você já registrou continua guardado."
            confirmar="Trocar na ficha"
          />
        </>
      )}
    </>
  )
}

function AntesDepois({ antes, depois }: { antes: string; depois: string }) {
  return (
    <dl className="tabular grid grid-cols-2 gap-2">
      <div className="rounded-campo bg-card-2 px-3 py-2.5">
        <dt className="text-micro text-muted-foreground">Hoje</dt>
        <dd className="text-body font-semibold">{antes}</dd>
      </div>
      <div className="rounded-campo bg-primary/14 px-3 py-2.5">
        <dt className="text-micro text-accent-text">Depois</dt>
        <dd className="text-body font-semibold">{depois}</dd>
      </div>
    </dl>
  )
}
