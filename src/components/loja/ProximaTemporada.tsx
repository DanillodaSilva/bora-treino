import { Capi } from '@/components/capi/Capi'
import { diaEMes } from '@/dominio/datas'
import { itensDaTemporada } from '@/dominio/loja'
import type { Temporada } from '@/dominio/temporadas'

export function ProximaTemporada({
  temporada,
  estagio,
}: {
  temporada: Temporada
  estagio: number
}) {
  return (
    <section className="cartao mt-5 p-4" aria-labelledby="titulo-proxima-temporada">
      <h2 id="titulo-proxima-temporada" className="text-body font-semibold text-balance">
        Próxima temporada: {temporada.nome}, a partir de {diaEMes(temporada.inicio)}
      </h2>
      <ul className="mt-2 grid grid-cols-2 gap-2">
        {itensDaTemporada(temporada.id).map((item) => (
          <li key={item.id} className="flex flex-col items-center gap-0.5 text-center">
            <Capi
              estagio={estagio}
              humor="feliz"
              tamanho={72}
              itens={{ [item.encaixe]: item.id }}
              silhueta
            />
            <span className="text-label text-muted-foreground">{item.nome}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
