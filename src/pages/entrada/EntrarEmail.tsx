import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { entrarComEmail } from '@/nuvem/conta'
import { mensagemDoErro } from '@/nuvem/erros'
import { BotaoEnviar, Campo, CampoSenha, CampoTexto, TelaEntrada } from './componentes'

const esquema = z.object({
  email: z.email('Digite um e-mail válido.'),
  senha: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres.'),
})

type Dados = z.infer<typeof esquema>

export default function EntrarEmail() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(esquema), defaultValues: { email: '', senha: '' } })

  async function enviar(d: Dados) {
    try {
      await entrarComEmail(d.email, d.senha)
    } catch (e) {
      const mensagem = mensagemDoErro(e)
      if (mensagem) toast.error(mensagem)
    }
  }

  return (
    <TelaEntrada titulo="Entrar com e-mail">
      <form className="flex flex-1 flex-col gap-4 pt-4" noValidate onSubmit={handleSubmit(enviar)}>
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
        <Campo rotulo="Senha" erro={errors.senha?.message}>
          <CampoSenha
            {...register('senha')}
            autoComplete="current-password"
            aria-invalid={!!errors.senha}
          />
        </Campo>
        <div className="mt-auto flex flex-col gap-2 pt-6">
          <BotaoEnviar carregando={isSubmitting}>Entrar</BotaoEnviar>
          <Link
            to="/esqueci-senha"
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'lg' }),
              'w-full text-accent-text',
            )}
          >
            Esqueci a senha
          </Link>
        </div>
      </form>
    </TelaEntrada>
  )
}
