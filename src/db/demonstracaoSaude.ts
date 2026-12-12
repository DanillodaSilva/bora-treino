import { agora, hojeISO, somarDias } from '@/dominio/datas'
import { simularSaude, type EstadoSaude } from '@/nativo/saude'
import { useUi } from '@/store/ui'

export type CenarioSaude = 'conectar' | 'conectado' | 'instalar'

const PASSOS = [8120, 5430, 10240, 7015, 3980, 9310, 6240]

export function demonstrarSaude(cenario: CenarioSaude): void {
  const estado: EstadoSaude = cenario === 'instalar' ? 'precisa_instalar' : 'disponivel'
  let permitido = cenario === 'conectado'
  const permissao = () => ({ peso: permitido, passos: permitido })
  simularSaude({
    disponibilidade: async () => ({ estado }),
    temPermissao: async () => permissao(),
    pedirPermissao: async () => {
      permitido = true
      return permissao()
    },
    lerPesos: async () => ({
      pesos: [0, 2].map((dias) => {
        const quando = new Date(agora().getTime() - dias * 86_400_000)
        quando.setHours(7, 30, 0, 0)
        return { id: `demo-${dias}`, quando: quando.toISOString(), kg: 78.4 + dias / 10 }
      }),
    }),
    lerPassosPorDia: async () => ({
      passos: PASSOS.map((total, i) => ({
        data: somarDias(hojeISO(), i - PASSOS.length + 1),
        total,
      })),
    }),
    abrirInstalacao: async () => undefined,
    abrirConfiguracoes: async () => {
      permitido = false
    },
  })
  useUi.setState({ saudeLigada: cenario === 'conectado', saudeLidaEm: null })
}
