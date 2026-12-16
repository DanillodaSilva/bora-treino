import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EASE_SAIDA } from '@/app/movimento'
import { useMedalhas, useVisualCapi } from '@/app/useMissoes'
import { Capi } from '@/components/capi/Capi'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { usePerfil } from '@/db/consultas'
import { marcarMedalhasVistas } from '@/db/repositorios'
import { itemDaMedalha, nomeComTipo } from '@/dominio/loja'
import { medalhaPorId, type Medalha } from '@/dominio/medalhas'
import { CORES_NIVEL, MedalhaIcone } from './MedalhaIcone'

function MedalhaGirando({ medalha }: { medalha: Medalha }) {
  const reduzido = useReducedMotion() ?? false
  return (
    <div className="relative grid size-28 place-items-center" style={{ perspective: 400 }}>
      <motion.span
        aria-hidden
        className="absolute inset-0 rounded-full"
        style={{
          background: `radial-gradient(circle, ${CORES_NIVEL[medalha.nivel]}66 0%, transparent 70%)`,
        }}
        initial={reduzido ? false : { opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: EASE_SAIDA }}
      />
      <motion.div
        initial={reduzido ? false : { rotateY: 0 }}
        animate={{ rotateY: reduzido ? 0 : 360 }}
        transition={{ duration: 0.7, ease: EASE_SAIDA }}
      >
        <MedalhaIcone nivel={medalha.nivel} conquistada tamanho={80} />
      </motion.div>
    </div>
  )
}

export function ComemoracaoMedalhas() {
  const navigate = useNavigate()
  const estados = useMedalhas()
  const perfil = usePerfil()
  const capi = useVisualCapi()
  const [dispensadas, setDispensadas] = useState<string[]>([])

  if (!estados || !perfil) return null
  const vistas = new Set([...(perfil.medalhasVistas ?? []), ...dispensadas])
  const novas = estados
    .filter((e) => e.conquistada && !vistas.has(e.id))
    .map((e) => medalhaPorId(e.id)!)
  if (!novas.length) return null

  const varias = novas.length >= 3
  const atual = novas[0]
  const ids = varias ? novas.map((m) => m.id) : [atual.id]
  const fechar = () => {
    setDispensadas((d) => [...d, ...ids])
    void marcarMedalhasVistas(ids)
  }
  const verMedalhas = () => {
    fechar()
    navigate('/medalhas')
  }
  const item = varias ? undefined : itemDaMedalha(atual.id)

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && fechar()}>
      <DialogContent key={varias ? 'varias' : atual.id} className="gap-5 text-center">
        {varias ? (
          <>
            <div className="flex flex-col items-center gap-1">
              <Capi
                estagio={capi.estagio}
                nome={capi.nome}
                itens={capi.itens}
                humor="comemorando"
                tamanho={96}
                className="-my-2"
              />
              <DialogTitle className="text-title">
                Você já tinha {novas.length} medalhas!
              </DialogTitle>
              <DialogDescription className="text-body">
                Elas vieram dos treinos que você já fez.
              </DialogDescription>
            </div>
            <ul className="grid max-h-[40dvh] grid-cols-3 gap-2 overflow-y-auto">
              {novas.map((m) => (
                <li
                  key={m.id}
                  className="flex flex-col items-center gap-1 rounded-campo bg-card-2 p-2"
                >
                  <MedalhaIcone nivel={m.nivel} conquistada tamanho={44} />
                  <span className="text-micro leading-tight font-semibold text-balance">
                    {m.nome}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <div className="flex items-center justify-center gap-1">
              <MedalhaGirando medalha={atual} />
              <Capi
                estagio={capi.estagio}
                nome={capi.nome}
                itens={capi.itens}
                humor="comemorando"
                tamanho={96}
                className="-my-2"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <DialogTitle className="text-title">Medalha nova!</DialogTitle>
              <p className="text-heading">{atual.nome}</p>
              <DialogDescription className="text-body">{atual.condicao}</DialogDescription>
              {item && (
                <p className="text-body font-semibold text-accent-text">
                  Desbloqueou: {nomeComTipo(item)}
                </p>
              )}
            </div>
          </>
        )}
        <div className="flex flex-col gap-2">
          <Button onClick={verMedalhas}>Ver medalhas</Button>
          <Button variant="secondary" onClick={fechar}>
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
