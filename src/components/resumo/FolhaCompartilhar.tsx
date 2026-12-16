import { useCallback } from 'react'
import { Folha } from '@/components/shared/Folha'
import {
  blocoDaParte,
  compartilharTreino,
  desenharTreino,
  type CapiDoTreino,
  type ParteDaImagem,
  type TreinoDaImagem,
} from '@/resumo/imagemTreino'
import { useUi } from '@/store/ui'
import { FolhaImagem } from './FolhaImagem'

interface Props {
  aberta: boolean
  aoFechar: () => void
  treino: TreinoDaImagem
  capi: CapiDoTreino
}

const PARTES: { parte: ParteDaImagem; rotulo: string }[] = [
  { parte: 'duracao', rotulo: 'Duração' },
  { parte: 'series', rotulo: 'Séries' },
  { parte: 'volume', rotulo: 'Volume' },
  { parte: 'recordes', rotulo: 'Recordes com carga' },
]

export function FolhaCompartilhar(props: Props) {
  return (
    <Folha aberta={props.aberta} aoFechar={props.aoFechar} titulo="Compartilhar treino">
      {props.aberta && <Conteudo {...props} />}
    </Folha>
  )
}

function Conteudo({ treino, capi, aoFechar }: Props) {
  const partes = useUi((s) => s.partesDoTreino)
  const mudarPartes = useUi((s) => s.mudarPartesDoTreino)
  const desenhar = useCallback(() => desenharTreino(treino, partes, capi), [treino, partes, capi])
  return (
    <FolhaImagem
      previa="Prévia da imagem do treino"
      partes={PARTES.map(({ parte, rotulo }) => ({
        id: parte,
        rotulo,
        tem: blocoDaParte(treino, parte) !== null,
        ligada: partes[parte],
      }))}
      semDado="nada neste treino"
      aoLigar={(parte, ligada) => mudarPartes({ [parte]: ligada })}
      desenhar={desenhar}
      enviar={(imagem) => compartilharTreino(imagem, treino, partes)}
      aoFechar={aoFechar}
    />
  )
}
