import { Switch } from '@/components/ui/switch'
import { usePerfil } from '@/db/consultas'
import { separarCarga } from '@/db/repositorios'
import { academiasVisiveis } from '@/dominio/academias'
import { separa } from '@/dominio/linhaDeCarga'

export function ChaveCargaPorAcademia({ chave }: { chave: string }) {
  const perfil = usePerfil()
  if (academiasVisiveis(perfil).length < 2) return null
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-campo bg-card-2 px-3 py-2 text-body">
      <span className="min-w-0 flex-1">Carga separada por academia</span>
      <Switch
        checked={separa(perfil, chave)}
        onCheckedChange={(v) => void separarCarga(chave, v)}
      />
    </label>
  )
}
