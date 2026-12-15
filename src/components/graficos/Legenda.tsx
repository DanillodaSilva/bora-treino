import type { SerieGrafico } from './tema'

export function Legenda({ series }: { series: SerieGrafico[] }) {
  if (series.length < 2) return null
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 px-1" aria-label="Legenda">
      {series.map((s) => (
        <li key={s.chave} className="flex items-center gap-1.5 text-micro text-muted-foreground">
          {s.linha === false ? (
            <span className="size-2.5 rounded-full" style={{ background: s.cor }} aria-hidden />
          ) : (
            <span className="h-0.5 w-4 rounded-full" style={{ background: s.cor }} aria-hidden />
          )}
          {s.nome}
        </li>
      ))}
    </ul>
  )
}

export function Dica({
  titulo,
  linhas,
}: {
  titulo: string
  linhas: { nome: string; valor: string; cor: string }[]
}) {
  return (
    <div className="rounded-campo border border-border bg-card px-3 py-2 shadow-lg">
      <p className="text-micro text-muted-foreground">{titulo}</p>
      {linhas.map((l) => (
        <p key={l.nome} className="tabular flex items-center gap-1.5 text-label">
          <span className="size-2 rounded-full" style={{ background: l.cor }} aria-hidden />
          <span className="text-muted-foreground">{l.nome}</span>
          <span className="font-semibold">{l.valor}</span>
        </p>
      ))}
    </div>
  )
}

export function TabelaOculta({
  titulo,
  colunas,
  linhas,
}: {
  titulo: string
  colunas: string[]
  linhas: (string | number)[][]
}) {
  return (
    <div className="sr-only">
      <table>
        <caption>{titulo}</caption>
        <thead>
          <tr>
            {colunas.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l, i) => (
            <tr key={i}>
              {l.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
