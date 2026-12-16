import { Gift, X } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { DadosJuntos } from '@/app/useJuntos'
import { useVisualCapi } from '@/app/useMissoes'
import { Button } from '@/components/ui/button'
import { dispensarJuntos } from '@/db/juntos'
import type { Amigo } from '@/dominio/amigos'
import {
  cumpriDesafio,
  type Desafio,
  faseDoDesafio,
  semanaDoDesafio,
  textoResultado,
} from '@/dominio/juntos'
import { FolhaDesafiar, SairDoDesafio } from './Desafios'
import { CapiParada, PontosSemana } from './PecasAmigo'

interface Props {
  desafio: Desafio
  amigo: Amigo
  dados: DadosJuntos
}

function AsDuas({ amigo, tamanho }: { amigo: Amigo; tamanho: number }) {
  const { nome, estagio, itens } = useVisualCapi()
  return (
    <div className="flex shrink-0 items-end -space-x-5">
      <CapiParada
        pessoa={{ apelido: 'Você', capi: nome, estagio, visual: itens }}
        tamanho={tamanho}
      />
      <CapiParada pessoa={amigo} tamanho={tamanho} />
    </div>
  )
}

function DiasDaSemana({ nome, dias, meta }: { nome: string; dias: number; meta: number }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="flex items-baseline justify-between gap-2 text-label">
        <span className="min-w-0 truncate">{nome}</span>
        <span className="tabular shrink-0 font-normal text-muted-foreground">
          {dias > meta ? `${dias} dias` : `${dias} de ${meta} dias`}
        </span>
      </p>
      <PontosSemana dias={dias} meta={meta} />
    </div>
  )
}

export function EmAndamento({ desafio, amigo, dados }: Props) {
  const semana = semanaDoDesafio(desafio, dados.hoje)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <AsDuas amigo={amigo} tamanho={64} />
        <div className="min-w-0 flex-1">
          <p className="text-body font-semibold text-balance">Desafio com {amigo.apelido}</p>
          <p className="tabular text-label font-normal text-muted-foreground">
            Semana {semana} de {desafio.semanas}
          </p>
        </div>
        <SairDoDesafio desafio={desafio} amigo={amigo} />
      </div>
      <DiasDaSemana
        nome="Você"
        dias={dados.meusDias(desafio)[semana - 1] ?? 0}
        meta={desafio.minhaMeta ?? 2}
      />
      <DiasDaSemana
        nome={amigo.apelido}
        dias={desafio.diasAmigo[semana - 1] ?? 0}
        meta={desafio.metaAmigo ?? 2}
      />
    </div>
  )
}

export function Terminado({ desafio, amigo, dados, temItem }: Props & { temItem: boolean }) {
  const navigate = useNavigate()
  const [desafiando, setDesafiando] = useState(false)
  const meusDias = dados.meusDias(desafio)
  const temOutro = dados.desafios.some(
    ({ item }) =>
      item.uid === amigo.uid && !['terminado', 'vencido'].includes(faseDoDesafio(item, dados.hoje)),
  )
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <AsDuas amigo={amigo} tamanho={64} />
        <div className="min-w-0 flex-1 self-center">
          <p className="text-label text-muted-foreground">Desafio com {amigo.apelido}</p>
          <p className="text-body font-semibold text-balance">
            {textoResultado(desafio, meusDias, amigo.apelido).replace(
              /(\d) (?=semana)/g,
              '$1\u00a0',
            )}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="-mt-2 -mr-3"
          aria-label={`Fechar o desafio com ${amigo.apelido}`}
          onClick={() => void dispensarJuntos(desafio.id)}
        >
          <X aria-hidden />
        </Button>
      </div>
      {temItem && cumpriDesafio(desafio, meusDias) && (
        <Button onClick={() => navigate('/loja')}>
          <Gift aria-hidden /> Pegar item
        </Button>
      )}
      {!temOutro && (
        <Button variant="secondary" onClick={() => setDesafiando(true)}>
          Desafiar de novo
        </Button>
      )}
      <FolhaDesafiar
        aberta={desafiando}
        aoFechar={() => setDesafiando(false)}
        amigo={amigo}
        minhaMeta={dados.perfil.diasPorSemana}
      />
    </div>
  )
}
