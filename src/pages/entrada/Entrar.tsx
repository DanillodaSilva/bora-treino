import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { abrirLink, LINKS } from '@/lib/links'
import { entrarComGoogle } from '@/nuvem/conta'
import { detalheDoErro, MENSAGENS_DE_ERRO, mensagemDoErro } from '@/nuvem/erros'
import { BotaoGoogle, CapiDaConta, TelaEntrada } from './componentes'

export default function Entrar() {
  const reduzido = useReducedMotion()
  const [carregando, setCarregando] = useState(false)

  async function google() {
    setCarregando(true)
    try {
      await entrarComGoogle()
    } catch (e) {
      const mensagem = mensagemDoErro(e)
      if (!mensagem) return
      const conhecido = mensagem === MENSAGENS_DE_ERRO.semInternet
      toast.error(mensagem, {
        description: conhecido ? undefined : detalheDoErro(e),
        duration: conhecido ? undefined : 12_000,
      })
    } finally {
      setCarregando(false)
    }
  }

  return (
    <TelaEntrada>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <motion.div
          initial={reduzido ? { opacity: 0 } : { y: -60, opacity: 0 }}
          animate={reduzido ? { opacity: 1 } : { y: [-60, 0, -14, 0], opacity: 1 }}
          transition={reduzido ? { duration: 0.15 } : { duration: 0.9, times: [0, 0.45, 0.7, 1] }}
        >
          <CapiDaConta tamanho={200} />
        </motion.div>
        <div className="flex flex-col gap-2">
          <h1 className="text-display">Bora treinar?</h1>
          <p className="mx-auto max-w-xs text-body text-balance text-muted-foreground">
            Entre para guardar seus treinos e não perder nada.
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-3 pt-6">
        <BotaoGoogle carregando={carregando} onClick={() => void google()} />
        <Link
          to="/entrar/email"
          className={buttonVariants({ variant: 'secondary', size: 'lg', className: 'w-full' })}
        >
          Entrar com e-mail
        </Link>
        <Link
          to="/criar-conta"
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'lg' }),
            'w-full text-accent-text',
          )}
        >
          Criar conta
        </Link>
        <nav aria-label="Documentos" className="flex justify-center">
          <button
            type="button"
            className="h-12 px-3 text-label font-normal text-muted-foreground underline underline-offset-2"
            onClick={() => void abrirLink(LINKS.privacidade)}
          >
            Privacidade
          </button>
          <button
            type="button"
            className="h-12 px-3 text-label font-normal text-muted-foreground underline underline-offset-2"
            onClick={() => void abrirLink(LINKS.termos)}
          >
            Termos
          </button>
        </nav>
      </div>
    </TelaEntrada>
  )
}
