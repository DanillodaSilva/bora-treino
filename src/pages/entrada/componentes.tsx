import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { useMemo, useState, type ComponentProps, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMissoes } from '@/app/useMissoes'
import { Capi } from '@/components/capi/Capi'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useHistorico, usePerfil } from '@/db/consultas'
import { agora } from '@/dominio/datas'
import { calcularMascote } from '@/dominio/mascote'
import { cn } from '@/lib/utils'

export function TelaEntrada({ titulo, children }: { titulo?: string; children: ReactNode }) {
  const navigate = useNavigate()
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col bg-background px-4 pb-[max(20px,env(safe-area-inset-bottom))]">
      {titulo ? (
        <TopoPilha titulo={titulo} aoVoltar={() => navigate(-1)} />
      ) : (
        <div className="pt-[max(12px,env(safe-area-inset-top))]" />
      )}
      {children}
    </main>
  )
}

export function CapiDaConta({ tamanho }: { tamanho: number }) {
  const perfil = usePerfil()
  const historico = useHistorico()
  const missoes = useMissoes()
  const estagio = useMemo(() => {
    if (!perfil || !historico) return 0
    return calcularMascote({
      sessoes: historico.sessoes,
      series: historico.series,
      diasPorSemana: perfil.diasPorSemana,
      treinos: [],
      agora: agora(),
      missoes: missoes?.recompensas,
    }).estagio
  }, [perfil, historico, missoes])
  return (
    <Capi
      estagio={estagio}
      humor="feliz"
      tamanho={tamanho}
      acenando
      itens={perfil?.visual ?? {}}
      nome={perfil?.nomeMascote || 'Capi'}
    />
  )
}

export function Campo({
  rotulo,
  erro,
  children,
}: {
  rotulo: string
  erro?: string
  children: ReactNode
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-label">{rotulo}</span>
      {children}
      {erro && (
        <span role="alert" className="text-label text-perigo">
          {erro}
        </span>
      )}
    </label>
  )
}

export function CampoTexto({ className, ...props }: ComponentProps<typeof Input>) {
  return <Input className={cn('h-12 rounded-campo text-base', className)} {...props} />
}

export function CampoSenha(props: ComponentProps<typeof Input>) {
  const [visivel, setVisivel] = useState(false)
  return (
    <div className="relative">
      <CampoTexto {...props} type={visivel ? 'text' : 'password'} className="pr-12" />
      <button
        type="button"
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-campo text-muted-foreground"
        aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
        aria-pressed={visivel}
        onClick={() => setVisivel((v) => !v)}
      >
        {visivel ? (
          <EyeOff className="size-5" aria-hidden />
        ) : (
          <Eye className="size-5" aria-hidden />
        )}
      </button>
    </div>
  )
}

export function BotaoEnviar({
  carregando,
  children,
}: {
  carregando: boolean
  children: ReactNode
}) {
  return (
    <Button type="submit" size="lg" className="w-full" disabled={carregando} aria-busy={carregando}>
      {carregando && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </Button>
  )
}

function LogoGoogle() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  )
}

export function BotaoGoogle({ carregando, onClick }: { carregando: boolean; onClick: () => void }) {
  return (
    <Button
      variant="outline"
      size="lg"
      className="w-full border-[#747775] bg-white font-[family-name:Roboto,system-ui,sans-serif] font-medium text-[#1F1F1F] dark:border-[#8E918F]"
      disabled={carregando}
      aria-busy={carregando}
      onClick={onClick}
    >
      {carregando ? <Loader2 className="animate-spin" aria-hidden /> : <LogoGoogle />}
      Continuar com Google
    </Button>
  )
}
