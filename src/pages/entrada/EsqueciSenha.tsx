import { zodResolver } from '@hookform/resolvers/zod'
import { MailCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { LINKS } from '@/lib/links'
import { esqueciSenha } from '@/nuvem/conta'
import { mensagemDoErro } from '@/nuvem/erros'
import { BotaoEnviar, Campo, CampoTexto, TelaEntrada } from './componentes'

const esquema = z.object({ email: z.email('Digite um e-mail válido.') })

type Dados = z.infer<typeof esquema>

export default function EsqueciSenha() {
  const [enviado, setEnviado] = useState(false)
  const aviso = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (enviado) aviso.current?.focus()
  }, [enviado])
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(esquema), defaultValues: { email: '' } })

  async function enviar(d: Dados) {
    try {
      await esqueciSenha(d.email, LINKS.redefinirSenha)
      setEnviado(true)
    } catch (e) {
      const mensagem = mensagemDoErro(e)
      if (mensagem) toast.error(mensagem)
    }
  }

  return (
    <TelaEntrada titulo="Esqueci a senha">
      {enviado ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <MailCheck className="size-12 text-sucesso" aria-hidden />
          <p ref={aviso} tabIndex={-1} role="status" className="max-w-xs text-body outline-none">
            Se existir uma conta com esse e-mail, o link chega em alguns minutos.
          </p>
        </div>
      ) : (
        <form
          className="flex flex-1 flex-col gap-4 pt-4"
          noValidate
          onSubmit={handleSubmit(enviar)}
        >
          <Campo rotulo="E-mail" erro={errors.email?.message}>
            <CampoTexto
              {...register('email')}
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              aria-invalid={!!errors.email}
            />
          </Campo>
          <div className="mt-auto pt-6">
            <BotaoEnviar carregando={isSubmitting}>Enviar link</BotaoEnviar>
          </div>
        </form>
      )}
    </TelaEntrada>
  )
}
