import { useTemAtualizacao, useTreinoEmAndamento } from '@/app/useAtualizacao'
import { Button } from '@/components/ui/button'
import { VERSAO } from '@/lib/versao'
import { atualizacaoNativa } from '@/nativo/atualizacao'
import { useAtualizacao } from '@/store/atualizacao'
import { useUi } from '@/store/ui'
import { Novidades } from './Novidades'

export function CartaoAtualizacao() {
  const consulta = useUi((s) => s.consultaAtualizacao)
  const { busca, buscar, abrir, atualizar } = useAtualizacao()
  const nova = useTemAtualizacao()
  const emAndamento = useTreinoEmAndamento()
  if (!atualizacaoNativa() || consulta?.ligada === false) return null

  const buscando = busca === 'buscando'
  const semInternet = busca === 'sem-internet' && !nova
  const emDia = !!consulta && consulta.instalada.versao === VERSAO && !nova
  const texto = nova
    ? `Versão ${consulta!.publicada!.versao} disponível`
    : semInternet
      ? 'Não deu para conferir agora.'
      : emDia
        ? `Versão ${VERSAO} · Você está com a mais nova`
        : `Versão ${VERSAO}`

  function atualizarAgora() {
    abrir()
    void atualizar()
  }

  return (
    <section className="cartao mt-3 flex flex-col gap-3 p-3" aria-labelledby="titulo-atualizacao">
      <div className="flex flex-col gap-1 px-1">
        <h2 id="titulo-atualizacao" className="text-heading">
          Atualização
        </h2>
        <p className="text-body text-muted-foreground" role="status">
          {texto}
        </p>
      </div>
      {nova && (
        <div className="px-1">
          <Novidades frases={consulta!.publicada!.novidades} />
        </div>
      )}
      {emAndamento && (
        <p id="atualizacao-treino" className="px-1 text-body">
          Termine o treino para atualizar.
        </p>
      )}
      <Button
        variant={nova ? 'default' : 'secondary'}
        disabled={emAndamento || buscando}
        aria-describedby={emAndamento ? 'atualizacao-treino' : undefined}
        onClick={nova ? atualizarAgora : () => void buscar()}
      >
        {nova
          ? 'Atualizar agora'
          : buscando
            ? 'Buscando…'
            : semInternet
              ? 'Tentar de novo'
              : 'Buscar atualização'}
      </Button>
    </section>
  )
}
