import { CalendarCheck, Handshake } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useJuntos } from '@/app/useJuntos'
import {
  asHoras,
  faseDoCombinado,
  faseDoDesafio,
  linhaDoDesafio,
  noLugar,
  semanaDoDesafio,
} from '@/dominio/juntos'
import { TreinaramJuntos } from './Combinados'

function Linha({ icone, children }: { icone: ReactNode; children: ReactNode }) {
  return (
    <li>
      <Link
        to="/amigos"
        className="flex min-h-12 items-center gap-2 rounded-campo text-label outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {icone}
        <span className="min-w-0 flex-1 text-pretty">{children}</span>
      </Link>
    </li>
  )
}

export function JuntosHoje() {
  const dados = useJuntos()
  if (!dados) return null
  const { hoje } = dados
  const feitos = dados.combinados.filter(({ item }) => faseDoCombinado(item, hoje) === 'feito')
  const deHoje = dados.combinados.filter(
    ({ item }) => item.data === hoje && faseDoCombinado(item, hoje) === 'marcado',
  )
  const desafios = dados.desafios.filter(({ item }) => faseDoDesafio(item, hoje) === 'andamento')
  return (
    <>
      {feitos.map(({ item, amigo }) => (
        <section key={item.id} className="cartao p-4" aria-label={`Treino com ${amigo.apelido}`}>
          <TreinaramJuntos combinado={item} amigo={amigo} dados={dados} />
        </section>
      ))}
      {deHoje.length + desafios.length > 0 && (
        <section className="cartao px-4 py-1" aria-label="Com os amigos">
          <ul className="divide-y divide-border">
            {deHoje.map(({ item, amigo }) => (
              <Linha
                key={item.id}
                icone={<CalendarCheck className="size-5 shrink-0 text-accent-text" aria-hidden />}
              >
                Hoje {asHoras(item.hora)} com {amigo.apelido}
                {item.onde && `, ${noLugar(item.onde)}`}.
              </Linha>
            ))}
            {desafios.map(({ item, amigo }) => (
              <Linha
                key={item.id}
                icone={<Handshake className="size-5 shrink-0 text-accent-text" aria-hidden />}
              >
                {linhaDoDesafio(
                  amigo.apelido,
                  dados.meusDias(item)[semanaDoDesafio(item, hoje) - 1] ?? 0,
                  item.minhaMeta ?? 2,
                )}
              </Linha>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
