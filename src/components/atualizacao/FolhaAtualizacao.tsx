import { toast } from 'sonner'
import { useVisualCapi } from '@/app/useMissoes'
import { Capi } from '@/components/capi/Capi'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import { tamanhoEmMb } from '@/dominio/atualizacao'
import { useAtualizacao } from '@/store/atualizacao'
import { useUi } from '@/store/ui'
import { Novidades } from './Novidades'

function Progresso({ porcento, texto }: { porcento: number; texto: string }) {
  return (
    <div className="flex flex-col gap-2 py-2">
      <div
        role="progressbar"
        aria-label="Baixando a atualização"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={porcento}
        className="h-2 overflow-hidden rounded-full bg-[var(--xp-trilho)]"
      >
        <div
          className="h-full origin-left bg-primary transition-transform duration-150 motion-reduce:transition-none"
          style={{ transform: `scaleX(${porcento / 100})` }}
        />
      </div>
      <p className="text-body tabular-nums">{texto}</p>
    </div>
  )
}

export function FolhaAtualizacao() {
  const publicada = useUi((s) => s.consultaAtualizacao?.publicada)
  const { aberta, passo, porcento, erro, fechar, atualizar, cancelar, abrirPermissao } =
    useAtualizacao()
  const capi = useVisualCapi()
  if (!publicada) return null

  return (
    <Folha aberta={aberta} aoFechar={fechar} titulo="Tem versão nova do Bora">
      <div className="flex flex-col gap-4 pb-1">
        <div className="flex items-center gap-3">
          <Capi {...capi} humor="feliz" acenando tamanho={96} className="shrink-0" />
          <p className="min-w-0 text-body text-muted-foreground">
            Versão {publicada.versao} · {tamanhoEmMb(publicada.tamanho)}
          </p>
        </div>

        {(passo === 'novidades' || passo === 'erro') && <Novidades frases={publicada.novidades} />}
        {passo === 'erro' && (
          <p role="alert" className="text-body font-semibold text-perigo">
            {erro}
          </p>
        )}
        {passo === 'permissao' && (
          <p className="text-body">
            O Android precisa que você libere o Bora para instalar atualizações. É só uma vez.
          </p>
        )}
        {passo === 'baixando' && <Progresso porcento={porcento} texto={`Baixando… ${porcento}%`} />}
        {passo === 'conferindo' && <Progresso porcento={100} texto="Abrindo o instalador…" />}

        <div className="flex flex-col gap-2">
          {(passo === 'novidades' || passo === 'erro') && (
            <Button size="lg" onClick={() => void atualizar()}>
              {passo === 'erro' ? 'Tentar de novo' : 'Atualizar agora'}
            </Button>
          )}
          {passo === 'permissao' && (
            <Button
              size="lg"
              onClick={() =>
                abrirPermissao().catch(() =>
                  toast.error('Não deu para abrir agora. Tente de novo.'),
                )
              }
            >
              Abrir configurações
            </Button>
          )}
          {passo === 'baixando' ? (
            <Button variant="secondary" size="lg" onClick={cancelar}>
              Cancelar
            </Button>
          ) : (
            passo !== 'conferindo' && (
              <Button variant="secondary" size="lg" onClick={fechar}>
                Agora não
              </Button>
            )
          )}
        </div>
      </div>
    </Folha>
  )
}
