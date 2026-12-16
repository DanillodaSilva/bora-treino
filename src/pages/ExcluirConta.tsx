import { Loader2, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Button } from '@/components/ui/button'
import { ContaDiferente, useConta } from '@/nuvem/conta'
import { MENSAGENS_DE_ERRO, mensagemDoErro } from '@/nuvem/erros'
import { excluirConta } from '@/nuvem/excluir'
import { ErroDeRede } from '@/nuvem/repositorio'
import { Campo, CampoSenha, CampoTexto } from './entrada/componentes'

const FALHA = 'Não deu para terminar. Nada foi apagado do celular; tente de novo.'

export default function ExcluirConta() {
  const navigate = useNavigate()
  const usuario = useConta((c) => c.usuario)
  const [texto, setTexto] = useState('')
  const [senha, setSenha] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const pedeSenha = usuario?.provedor === 'email'
  const pode = texto.trim().toUpperCase() === 'EXCLUIR' && (!pedeSenha || senha.length > 0)

  async function excluir() {
    if (!usuario || !pode) return
    setOcupado(true)
    try {
      await excluirConta(usuario, pedeSenha ? senha : null)
      toast('Conta excluída.')
    } catch (e) {
      if (e instanceof ContaDiferente) toast.error(e.message)
      else if (e instanceof ErroDeRede) toast.error(FALHA)
      else {
        const mensagem = mensagemDoErro(e)
        const generica: string[] = [MENSAGENS_DE_ERRO.outro, MENSAGENS_DE_ERRO.semInternet]
        if (mensagem) toast.error(generica.includes(mensagem) ? FALHA : mensagem)
      }
      setOcupado(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col bg-background px-4 pb-[max(20px,env(safe-area-inset-bottom))]">
      <TopoPilha titulo="Excluir conta" aoVoltar={() => navigate(-1)} />
      <form
        className="flex flex-1 flex-col gap-4 pt-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void excluir()
        }}
      >
        <div className="flex gap-3 rounded-card border border-perigo/40 bg-perigo/8 p-4">
          <TriangleAlert className="size-6 shrink-0 text-perigo" aria-hidden />
          <p className="text-body">
            Seus treinos, fichas, pesagens, moedas e itens da Capi serão apagados deste celular e da
            nuvem. Suas fotos de evolução serão apagadas deste celular. Não dá para desfazer.
          </p>
        </div>
        <Campo rotulo="Digite EXCLUIR para confirmar">
          <CampoTexto
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
          />
        </Campo>
        {pedeSenha && (
          <Campo rotulo="Senha">
            <CampoSenha
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="current-password"
            />
          </Campo>
        )}
        <div className="mt-auto pt-6">
          <Button
            type="submit"
            variant="destructive"
            size="lg"
            className="w-full"
            disabled={!pode || ocupado}
            aria-busy={ocupado}
          >
            {ocupado && <Loader2 className="animate-spin" aria-hidden />}
            Excluir conta
          </Button>
        </div>
      </form>
    </main>
  )
}
