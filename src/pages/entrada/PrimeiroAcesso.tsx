import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Confirmar } from '@/components/shared/Confirmar'
import { db } from '@/db/banco'
import { sairDoLogin, useConta } from '@/nuvem/conta'
import { repositorio } from '@/nuvem/nuvem'
import {
  apagarTudoDe,
  avaliar,
  baixar,
  juntar,
  levar,
  type Situacao,
  usarSoDaConta,
} from '@/nuvem/primeiroAcesso'
import { ErroDeRede } from '@/nuvem/repositorio'
import { CapiDaConta, TelaEntrada } from './componentes'
import { FolhaPrimeiroAcesso, type VariantePrimeiroAcesso } from './FolhaPrimeiroAcesso'

const PREVIAS: VariantePrimeiroAcesso[] = [
  'levar',
  'juntar',
  'outraConta',
  'baixando',
  'semInternet',
]

type Confirmacao = 'usarSoConta' | 'apagarLocais' | null

export default function PrimeiroAcesso() {
  const navigate = useNavigate()
  const [busca] = useSearchParams()
  const previa = import.meta.env.DEV ? PREVIAS.find((v) => v === busca.get('previa')) : undefined
  const uid = useConta((c) => c.usuario?.uid)
  const [variante, setVariante] = useState<VariantePrimeiroAcesso | null>(null)
  const [ocupado, setOcupado] = useState(true)
  const [progresso, setProgresso] = useState(0)
  const [confirmar, setConfirmar] = useState<Confirmacao>(null)

  const executar = useCallback(
    async (acao: () => Promise<void>, emCurso: VariantePrimeiroAcesso | null = null) => {
      setOcupado(true)
      if (emCurso) setVariante(emCurso)
      try {
        await acao()
        navigate('/', { replace: true })
      } catch (e) {
        if (e instanceof ErroDeRede) setVariante('semInternet')
        else toast.error('Não deu para terminar. Tente de novo.')
      } finally {
        setOcupado(false)
      }
    },
    [navigate],
  )

  const aplicar = useCallback(
    (situacao: Situacao) => {
      setOcupado(false)
      if (!uid) return
      if (situacao === 'pronto') navigate('/', { replace: true })
      else if (situacao === 'abertura') navigate('/abertura', { replace: true })
      else if (situacao === 'baixar')
        void executar(() => baixar(db, repositorio(), uid, setProgresso), 'baixando')
      else setVariante(situacao)
    },
    [uid, navigate, executar],
  )

  const falhar = useCallback((e: unknown) => {
    setOcupado(false)
    setVariante('semInternet')
    if (!(e instanceof ErroDeRede)) toast.error('Não deu para terminar. Tente de novo.')
  }, [])

  const examinar = useCallback(() => {
    if (uid) avaliar(db, repositorio(), uid).then(aplicar, falhar)
  }, [uid, aplicar, falhar])

  useEffect(() => {
    if (!previa) examinar()
  }, [previa, examinar])

  const visivel = previa ?? variante

  return (
    <TelaEntrada>
      <div className="flex flex-1 flex-col items-center justify-center pb-48">
        <CapiDaConta tamanho={160} />
      </div>
      <FolhaPrimeiroAcesso
        variante={visivel}
        ocupado={ocupado}
        progresso={previa === 'baixando' ? 0.42 : progresso}
        aoLevar={() => uid && void executar(() => levar(db, repositorio(), uid))}
        aoJuntar={() => uid && void executar(() => juntar(db, repositorio(), uid))}
        aoUsarSoConta={() => setConfirmar('usarSoConta')}
        aoApagarLocais={() => setConfirmar('apagarLocais')}
        aoTentarDeNovo={() => {
          setOcupado(true)
          examinar()
        }}
        aoSair={() => {
          sairDoLogin().catch(() => toast.error('Não deu para sair agora. Tente de novo.'))
        }}
      />
      <Confirmar
        aberto={confirmar === 'usarSoConta'}
        aoFechar={() => setConfirmar(null)}
        aoConfirmar={() => {
          setConfirmar(null)
          if (uid)
            void executar(() => usarSoDaConta(db, repositorio(), uid, setProgresso), 'baixando')
        }}
        titulo="Usar só os treinos da conta?"
        descricao="Os treinos deste celular serão apagados. Não dá para desfazer."
        confirmar="Apagar e usar os da conta"
        perigo
      />
      <Confirmar
        aberto={confirmar === 'apagarLocais'}
        aoFechar={() => setConfirmar(null)}
        aoConfirmar={() => {
          setConfirmar(null)
          setOcupado(true)
          apagarTudoDe(db).then(examinar, () => {
            setOcupado(false)
            toast.error('Não deu para apagar. Tente de novo.')
          })
        }}
        titulo="Apagar os dados deste celular?"
        descricao="Os treinos da outra conta serão apagados deste celular. Não dá para desfazer."
        confirmar="Apagar e continuar"
        perigo
      />
    </TelaEntrada>
  )
}
