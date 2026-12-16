import { Segmentado } from '@/components/shared/Segmentado'
import { Input } from '@/components/ui/input'
import { dataDaFotoVale, dataMaisAntiga, POSES } from '@/dominio/fotos'
import type { DataISO, Pose } from '@/tipos'

interface Props {
  pose: Pose
  data: DataISO
  hoje: DataISO
  aoMudarPose: (pose: Pose) => void
  aoMudarData: (data: DataISO) => void
}

export function PoseEData({ pose, data, hoje, aoMudarPose, aoMudarData }: Props) {
  const vale = dataDaFotoVale(data, hoje)
  return (
    <div className="flex flex-col gap-3">
      <Segmentado rotulo="Pose" opcoes={POSES} valor={pose} aoMudar={aoMudarPose} />
      <label className="flex flex-col gap-1.5">
        <span className="text-label font-semibold">Data da foto</span>
        <Input
          type="date"
          value={data}
          min={dataMaisAntiga(hoje)}
          max={hoje}
          aria-invalid={!vale}
          aria-describedby={vale ? undefined : 'erro-data-foto'}
          onChange={(e) => aoMudarData(e.target.value)}
          className="h-12 rounded-campo text-base"
        />
        {!vale && (
          <span id="erro-data-foto" role="alert" className="text-label text-perigo">
            Use uma data de até 10 anos atrás, sem passar de hoje.
          </span>
        )}
      </label>
    </div>
  )
}
