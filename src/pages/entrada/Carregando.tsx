import { Capi } from '@/components/capi/Capi'

export function Carregando() {
  return (
    <main
      className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background"
      aria-busy="true"
      aria-label="Carregando"
    >
      <Capi estagio={0} humor="feliz" tamanho={120} />
      <p role="status" className="sr-only">
        Carregando…
      </p>
    </main>
  )
}

export function ConfiguracaoAusente() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-3 bg-background px-6 text-center">
      <h1 className="text-title">Configuração da nuvem ausente</h1>
      <p className="text-body text-muted-foreground">
        Crie o arquivo .env.local a partir do .env.example e reinicie o servidor.
      </p>
    </main>
  )
}
