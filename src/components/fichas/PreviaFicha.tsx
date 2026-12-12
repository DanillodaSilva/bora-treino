import { resumoExercicio } from '@/components/shared/EditorFicha'
import { Button } from '@/components/ui/button'
import { NOMES_DIAS } from '@/dominio/datas'
import { TEXTO_CUIDADO } from '@/dominio/fichasProntas'
import { agruparConjuntos, nomeDoConjunto } from '@/dominio/ordem'
import { LETRAS, type RascunhoFicha } from '@/importacao/tipos'

function semDia(rascunho: RascunhoFicha): string | null {
  const letras = rascunho.treinos.flatMap((t, i) => (t.dias.length ? [] : [LETRAS[i]]))
  if (!letras.length) return null
  if (letras.length === 1)
    return `O Treino ${letras[0]} fica sem dia. Você pode fazer quando quiser.`
  const lista = `${letras.slice(0, -1).join(', ')} e ${letras.at(-1)}`
  return `Os Treinos ${lista} ficam sem dia. Você pode fazer quando quiser.`
}

interface Props {
  rascunho: RascunhoFicha
  meta: number
  dias: number
  salvando: boolean
  aoUsar: () => void
  aoEditar: () => void
}

export function PreviaFicha({ rascunho, meta, dias, salvando, aoUsar, aoEditar }: Props) {
  const aviso = semDia(rascunho)
  return (
    <div className="flex flex-col gap-3 pb-2">
      {aviso && <p className="rounded-campo bg-card-2 p-3 text-body">{aviso}</p>}
      {dias !== meta && (
        <p className="rounded-campo bg-card-2 p-3 text-body">
          Sua meta continua em {meta} {meta === 1 ? 'treino' : 'treinos'} por semana. Dá para mudar
          no Perfil.
        </p>
      )}
      {rascunho.treinos.map((t, i) => (
        <section key={t.id} className="rounded-campo bg-card-2 p-3">
          <h3 className="text-body font-bold">
            Treino {LETRAS[i]} · {t.nome}
          </h3>
          <p className="text-label text-muted-foreground">
            {t.dias.length ? t.dias.map((d) => NOMES_DIAS[d].curto).join(', ') : 'Sem dia'}
          </p>
          <ul className="mt-2 flex flex-col gap-2">
            {agruparConjuntos(t.exercicios).map((membros) => (
              <li key={membros[0].id}>
                {membros.length > 1 && (
                  <p className="text-label text-accent-text">{nomeDoConjunto(membros.length)}</p>
                )}
                {membros.map((e) => (
                  <p key={e.id} className="text-body">
                    {e.nome}
                    <span className="tabular block text-label text-muted-foreground">
                      {resumoExercicio(e)}
                    </span>
                  </p>
                ))}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="px-1 text-label text-muted-foreground">{TEXTO_CUIDADO}</p>
      <div className="sticky bottom-0 flex flex-col gap-2 bg-card pt-2">
        <Button size="lg" disabled={salvando} onClick={aoUsar}>
          Usar esta ficha
        </Button>
        <Button variant="secondary" disabled={salvando} onClick={aoEditar}>
          Editar antes
        </Button>
      </div>
    </div>
  )
}
