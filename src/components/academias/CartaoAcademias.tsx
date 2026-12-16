import { EyeOff, MapPin, PencilLine, Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import { adicionarAcademia, esconderAcademia, renomearAcademia } from '@/db/academias'
import { academiasVisiveis } from '@/dominio/academias'
import type { Academia, Perfil } from '@/tipos'
import { CampoAcademia } from './CampoAcademia'

export function CartaoAcademias({ perfil }: { perfil: Perfil }) {
  const [adicionando, setAdicionando] = useState(false)
  const [editando, setEditando] = useState<Academia | null>(null)
  const academias = academiasVisiveis(perfil)

  async function esconder({ id, nome }: Academia) {
    const erro = await esconderAcademia(id)
    if (erro) return toast.error(erro)
    setEditando(null)
    toast(`${nome} escondida`, {
      duration: 5000,
      action: { label: 'Desfazer', onClick: () => void esconderAcademia(id, false) },
    })
  }

  return (
    <section className="cartao mt-3 flex flex-col p-1.5" aria-labelledby="titulo-academias">
      <div className="flex min-h-12 items-center gap-2 px-2.5">
        <h2 id="titulo-academias" className="flex-1 text-heading">
          Academias
        </h2>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Adicionar academia"
          className="text-accent-text"
          onClick={() => setAdicionando(true)}
        >
          <Plus aria-hidden /> Adicionar
        </Button>
      </div>
      {academias.length ? (
        <ul className="flex flex-col">
          {academias.map((a) => (
            <li key={a.id} className="border-t border-border">
              <button
                type="button"
                onClick={() => setEditando(a)}
                aria-label={`Mudar ${a.nome}`}
                className="flex min-h-12 w-full items-center gap-3 rounded-campo px-2.5 py-2 text-left text-body outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <MapPin className="size-5 shrink-0 text-accent-text" aria-hidden />
                <span className="min-w-0 flex-1 break-words">{a.nome}</span>
                {a.id === perfil.academiaAtual && academias.length > 1 && (
                  <span className="shrink-0 text-label text-muted-foreground">atual</span>
                )}
                <PencilLine className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-2.5 pb-2 text-label text-muted-foreground">
          Treina em mais de uma academia? O Bora guarda a carga das máquinas de cada uma.
        </p>
      )}

      <Folha
        aberta={adicionando}
        aoFechar={() => setAdicionando(false)}
        titulo="Adicionar academia"
        descricao={academias.length ? undefined : 'Seus treinos até hoje ficam nesta academia.'}
      >
        <div className="pb-2">
          <CampoAcademia
            rotulo="Nova academia"
            acao="Adicionar"
            aoSalvar={async (nome) => {
              const r = await adicionarAcademia(nome)
              if ('erro' in r) return r.erro
              setAdicionando(false)
              return null
            }}
          />
        </div>
      </Folha>

      <Folha
        aberta={editando !== null}
        aoFechar={() => setEditando(null)}
        titulo={editando?.nome ?? ''}
      >
        {editando && (
          <div className="flex flex-col gap-3 pb-2">
            <CampoAcademia
              key={editando.id}
              rotulo="Nome"
              acao="Renomear"
              inicial={editando.nome}
              aoSalvar={async (nome) => {
                const erro = await renomearAcademia(editando.id, nome)
                if (!erro) setEditando(null)
                return erro
              }}
            />
            {academias.length > 1 && (
              <div className="flex flex-col gap-1 border-t border-border pt-3">
                <Button variant="ghost" onClick={() => void esconder(editando)}>
                  <EyeOff aria-hidden /> Esconder
                </Button>
                <p className="text-center text-label text-muted-foreground">
                  Sai da lista, mas o histórico continua guardado.
                </p>
              </div>
            )}
          </div>
        )}
      </Folha>
    </section>
  )
}
