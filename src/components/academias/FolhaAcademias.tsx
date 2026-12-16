import { Check } from 'lucide-react'
import { Folha } from '@/components/shared/Folha'
import { OpcaoRadio } from '@/components/shared/OpcaoRadio'
import { adicionarAcademia } from '@/db/academias'
import { academiasVisiveis } from '@/dominio/academias'
import type { Id, Perfil } from '@/tipos'
import { CampoAcademia } from './CampoAcademia'

interface Props {
  aberta: boolean
  aoFechar: () => void
  perfil: Perfil | null | undefined
  atual: Id | null | undefined
  aoEscolher: (id: Id) => void
  titulo?: string
  comNova?: boolean
}

export function FolhaAcademias({
  aberta,
  aoFechar,
  perfil,
  atual,
  aoEscolher,
  titulo = 'Onde você está treinando?',
  comNova = true,
}: Props) {
  const academias = academiasVisiveis(perfil)

  function escolher(id: Id) {
    aoFechar()
    aoEscolher(id)
  }

  return (
    <Folha aberta={aberta} aoFechar={aoFechar} titulo={titulo}>
      <div className="flex flex-col gap-4 pb-2">
        {academias.length > 0 && (
          <div role="radiogroup" aria-label={titulo} className="flex flex-col gap-2">
            {academias.map((a) => (
              <OpcaoRadio
                key={a.id}
                ativo={a.id === atual}
                onClick={() => escolher(a.id)}
                className="flex min-h-14 items-center gap-3 bg-card-2 px-4 py-2"
              >
                <span className="min-w-0 flex-1 text-body font-semibold break-words">{a.nome}</span>
                {a.id === atual && (
                  <Check className="size-5 shrink-0 text-accent-text" strokeWidth={3} aria-hidden />
                )}
              </OpcaoRadio>
            ))}
          </div>
        )}
        {comNova && (
          <div className="flex flex-col gap-2">
            <CampoAcademia
              rotulo="Nova academia"
              acao="Adicionar"
              aoSalvar={async (nome) => {
                const r = await adicionarAcademia(nome)
                if ('erro' in r) return r.erro
                escolher(r.academia.id)
                return null
              }}
            />
            {!academias.length && (
              <p className="text-label text-muted-foreground">
                Seus treinos até hoje ficam nesta academia.
              </p>
            )}
          </div>
        )}
      </div>
    </Folha>
  )
}
