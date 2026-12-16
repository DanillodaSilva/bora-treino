import { useCallback, useState } from 'react'
import { Folha } from '@/components/shared/Folha'
import type { Retrospectiva } from '@/dominio/retrospectiva'
import {
  blocoDoAno,
  compartilharAno,
  desenharAno,
  type ParteDoAno,
  type PartesDoAno,
} from '@/resumo/imagemAno'
import type { CapiDaImagem } from '@/resumo/pecasDaImagem'
import { FolhaImagem } from './FolhaImagem'

interface Props {
  aberta: boolean
  aoFechar: () => void
  retro: Retrospectiva
  capi: CapiDaImagem
}

const PARTES: { parte: ParteDoAno; rotulo: string }[] = [
  { parte: 'dias', rotulo: 'Dias treinados' },
  { parte: 'horas', rotulo: 'Horas de treino' },
  { parte: 'toneladas', rotulo: 'Toneladas' },
  { parte: 'evolucao', rotulo: 'Maior evolução' },
]

export function FolhaCompartilharAno(props: Props) {
  return (
    <Folha aberta={props.aberta} aoFechar={props.aoFechar} titulo="Compartilhar retrospectiva">
      {props.aberta && <Conteudo {...props} />}
    </Folha>
  )
}

function Conteudo({ retro, capi, aoFechar }: Props) {
  const [partes, setPartes] = useState<PartesDoAno>({
    dias: true,
    horas: true,
    toneladas: true,
    evolucao: true,
  })
  const desenhar = useCallback(() => desenharAno(retro, partes, capi), [retro, partes, capi])
  return (
    <FolhaImagem
      previa="Prévia da imagem da retrospectiva"
      partes={PARTES.map(({ parte, rotulo }) => ({
        id: parte,
        rotulo,
        tem: blocoDoAno(retro, parte) !== null,
        ligada: partes[parte],
      }))}
      semDado="nada neste ano"
      aoLigar={(parte, ligada) => setPartes((p) => ({ ...p, [parte]: ligada }))}
      desenhar={desenhar}
      enviar={(imagem) => compartilharAno(imagem, retro, partes)}
      aoFechar={aoFechar}
    />
  )
}
