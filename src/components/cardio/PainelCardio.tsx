import { Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Barras } from '@/components/graficos/Barras'
import { Linha } from '@/components/graficos/Linha'
import { COR } from '@/components/graficos/tema'
import { CartaoNumero } from '@/components/shared/CartaoNumero'
import { Segmentado } from '@/components/shared/Segmentado'
import {
  cardioPorSemana,
  cardioPorTipo,
  fmtKm,
  fmtRitmo,
  NOMES_CARDIO,
  numeroDoRitmo,
  unidadeDoRitmo,
  type CardioDoTipo,
  type Marca,
} from '@/dominio/cardio'
import { dataCurta, diaEMes } from '@/dominio/datas'
import { numeroCarga } from '@/dominio/formatos'
import type { DataISO, Sessao } from '@/tipos'

const SEMANAS = 12

export function PainelCardio({ sessoes, hoje }: { sessoes: Sessao[]; hoje: DataISO }) {
  const { semanas, tipos } = useMemo(
    () => ({
      semanas: cardioPorSemana(sessoes, hoje, SEMANAS).map((s) => ({
        rotulo: dataCurta(s.inicio),
        minutos: s.minutos,
      })),
      tipos: cardioPorTipo(sessoes),
    }),
    [sessoes, hoje],
  )
  const temMinutos = semanas.some((s) => s.minutos > 0)

  return (
    <>
      <section className="cartao flex flex-col gap-2 p-3" aria-labelledby="titulo-cardio">
        <h2 id="titulo-cardio" className="px-1 text-heading">
          Cardio
        </h2>
        {temMinutos ? (
          <>
            <p className="px-1 text-label text-muted-foreground">Minutos por semana</p>
            <Barras
              titulo="Minutos de cardio por semana nas últimas 12 semanas"
              dados={semanas}
              series={[{ chave: 'minutos', nome: 'Minutos', cor: COR.serie1 }]}
              formatar={(v) => String(v)}
              rotuloDica={(r) => `Semana de ${r}`}
            />
          </>
        ) : (
          <p className="px-1 text-body text-muted-foreground">
            {tipos.length
              ? 'Nenhum cardio nas últimas 12 semanas.'
              : 'Registre um cardio ao concluir o treino para ver a evolução aqui.'}
          </p>
        )}
      </section>
      {tipos.map((t) => (
        <CartaoTipo key={t.tipo} dados={t} />
      ))}
    </>
  )
}

type Visao = 'ritmo' | 'km'

function CartaoTipo({ dados }: { dados: CardioDoTipo }) {
  const { tipo, ultima, distancia, tempo, ritmo, pontos } = dados
  const [visao, setVisao] = useState<Visao>('ritmo')
  const nome = NOMES_CARDIO[tipo]
  const unidade = unidadeDoRitmo(tipo)
  const rotuloRitmo = unidade === 'km/h' ? 'Velocidade' : 'Ritmo'
  const idTitulo = `cardio-${tipo}`
  return (
    <section className="cartao flex flex-col gap-3 p-3" aria-labelledby={idTitulo}>
      <div className="px-1">
        <h3 id={idTitulo} className="text-heading">
          {nome}
        </h3>
        <p className="tabular text-label text-muted-foreground">
          Última vez em {diaEMes(ultima.data)}: {ultima.texto.slice(nome.length + 3)}
        </p>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))] gap-2">
        {distancia && (
          <Melhor rotulo="Maior distância" marca={distancia} texto={fmtKm(distancia.valor)} />
        )}
        {tempo && <Melhor rotulo="Maior tempo" marca={tempo} texto={`${tempo.valor} min`} />}
        {ritmo && (
          <Melhor
            rotulo={unidade === 'km/h' ? 'Maior velocidade' : 'Melhor ritmo'}
            marca={ritmo}
            texto={fmtRitmo(ritmo.valor, tipo)}
          />
        )}
      </div>
      {pontos.length > 1 && (
        <>
          <Segmentado<Visao>
            rotulo={`Gráfico de ${nome}`}
            opcoes={[
              { valor: 'ritmo', rotulo: rotuloRitmo },
              { valor: 'km', rotulo: 'Distância' },
            ]}
            valor={visao}
            aoMudar={setVisao}
          />
          {visao === 'ritmo' ? (
            <Linha
              key="ritmo"
              titulo={`${rotuloRitmo} de ${nome} em ${unidade}`}
              dados={pontos.map((p) => ({ data: p.data, valor: p.ritmo }))}
              series={[{ chave: 'valor', nome: rotuloRitmo, cor: COR.serie1 }]}
              formatar={(v) => numeroDoRitmo(v, tipo)}
              altura={160}
            />
          ) : (
            <Linha
              key="km"
              titulo={`Distância de ${nome} em quilômetros`}
              dados={pontos.map((p) => ({ data: p.data, valor: p.km }))}
              series={[{ chave: 'valor', nome: 'Distância', cor: COR.serie1 }]}
              formatar={numeroCarga}
              altura={160}
            />
          )}
          <p className="px-1 text-label text-muted-foreground">
            {visao === 'km'
              ? 'Em quilômetros.'
              : unidade === 'km/h'
                ? 'Em km/h. Quanto maior, mais rápido.'
                : `Em ${unidade === 'min/km' ? 'minutos por km' : 'minutos por 500 m'}. Quanto menor, mais rápido.`}
          </p>
        </>
      )}
    </section>
  )
}

function Melhor({ rotulo, marca, texto }: { rotulo: string; marca: Marca; texto: string }) {
  return (
    <CartaoNumero
      rotulo={rotulo}
      destaque={marca.recorde ? 'recorde' : undefined}
      valor={
        <span className="inline-flex flex-wrap items-center gap-1">
          {marca.recorde && <Trophy className="size-4" aria-label="Recorde:" />}
          {texto}
        </span>
      }
    />
  )
}
