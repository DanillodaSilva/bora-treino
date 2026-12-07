import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface Props {
  aberto: boolean
  aoFechar: () => void
  aoConfirmar: () => void
  titulo: string
  descricao?: string
  confirmar?: string
  cancelar?: string
  perigo?: boolean
}

export function Confirmar({
  aberto,
  aoFechar,
  aoConfirmar,
  titulo,
  descricao,
  confirmar = 'Confirmar',
  cancelar = 'Cancelar',
  perigo = false,
}: Props) {
  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent showCloseButton={false} className="max-w-sm">
        <DialogHeader className="text-left">
          <DialogTitle className="text-heading">{titulo}</DialogTitle>
          {descricao && <DialogDescription className="text-body">{descricao}</DialogDescription>}
        </DialogHeader>
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button
            variant={perigo ? 'destructive' : 'default'}
            onClick={() => {
              aoConfirmar()
              aoFechar()
            }}
          >
            {confirmar}
          </Button>
          <Button variant="secondary" onClick={aoFechar}>
            {cancelar}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
