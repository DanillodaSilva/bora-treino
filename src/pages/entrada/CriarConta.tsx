import { zodResolver } from '@hookform/resolvers/zod'
import { Check } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { abrirLink, LINKS } from '@/lib/links'
import { cn } from '@/lib/utils'
import { criarConta } from '@/nuvem/conta'
import { mensagemDoErro } from '@/nuvem/erros'
import { BotaoEnviar, Campo, CampoSenha, CampoTexto, TelaEntrada } from './componentes'

const esquema = z
  .object({
    nome: z.string().trim().min(1, 'Digite seu nome.').max(40, 'Use até 40 letras.'),
    email: z.email('Digite um e-mail válido.'),
    senha: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres.'),
    confirmar: z.string(),
    aceite: z.boolean().refine((v) => v, 'Aceite os Termos e a Política de Privacidade.'),
  })
  .refine((d) => d.senha === d.confirmar, {
    path: ['confirmar'],
    message: 'As senhas não são iguais.',
  })

type Dados = z.infer<typeof esquema>

export default function CriarConta() {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({
    resolver: zodResolver(esquema),
    defaultValues: { nome: '', email: '', senha: '', confirmar: '', aceite: false },
  })

  async function enviar(d: Dados) {
    try {
      await criarConta(d.nome, d.email, d.senha)
    } catch (e) {
      const mensagem = mensagemDoErro(e)
      if (mensagem) toast.error(mensagem)
    }
  }

  return (
    <TelaEntrada titulo="Criar conta">
      <form className="flex flex-1 flex-col gap-4 pt-4" noValidate onSubmit={handleSubmit(enviar)}>
        <Campo rotulo="Nome" erro={errors.nome?.message}>
          <CampoTexto
            {...register('nome')}
            autoComplete="given-name"
            maxLength={40}
            aria-invalid={!!errors.nome}
          />
        </Campo>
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
            autoComplete="new-password"
            aria-invalid={!!errors.senha}
          />
        </Campo>
        <Campo rotulo="Confirmar senha" erro={errors.confirmar?.message}>
          <CampoSenha
            {...register('confirmar')}
            autoComplete="new-password"
            aria-invalid={!!errors.confirmar}
          />
        </Campo>
        <Controller
          control={control}
          name="aceite"
          render={({ field, fieldState }) => (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-start gap-3">
                <button
                  ref={field.ref}
                  type="button"
                  role="checkbox"
                  aria-checked={field.value}
                  aria-invalid={!!fieldState.error}
                  aria-labelledby="aceite-texto"
                  onClick={() => field.onChange(!field.value)}
                  className="-m-3 flex size-12 shrink-0 items-center justify-center"
                >
                  <span
                    className={cn(
                      'flex size-6 items-center justify-center rounded-md border-2 transition-colors',
                      field.value ? 'border-primary bg-primary' : 'border-input',
                    )}
                  >
                    {field.value && (
                      <Check className="size-4 text-primary-foreground" strokeWidth={3} />
                    )}
                  </span>
                </button>
                <p id="aceite-texto" className="pt-0.5 text-body">
                  Li e aceito os{' '}
                  <button
                    type="button"
                    className="font-semibold text-accent-text underline underline-offset-2"
                    onClick={() => void abrirLink(LINKS.termos)}
                  >
                    Termos
                  </button>{' '}
                  e a{' '}
                  <button
                    type="button"
                    className="font-semibold text-accent-text underline underline-offset-2"
                    onClick={() => void abrirLink(LINKS.privacidade)}
                  >
                    Política de Privacidade
                  </button>
                </p>
              </div>
              {fieldState.error && (
                <span role="alert" className="text-label text-perigo">
                  {fieldState.error.message}
                </span>
              )}
            </div>
          )}
        />
        <div className="mt-auto pt-6">
          <BotaoEnviar carregando={isSubmitting}>Criar conta</BotaoEnviar>
        </div>
      </form>
    </TelaEntrada>
  )
}
