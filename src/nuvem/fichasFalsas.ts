import type { FichaCompartilhada } from '@/dominio/fichaCompartilhada'
import { ErroFichas, type NuvemFichas } from './fichas'

export class FichasFalsas implements NuvemFichas {
  offline = false
  readonly enviadas = new Map<string, unknown>()

  private async rede() {
    if (this.offline) throw new ErroFichas('rede')
  }

  async enviar(ficha: FichaCompartilhada) {
    await this.rede()
    const texto = JSON.stringify(ficha)
    const igual = [...this.enviadas].find(([, f]) => JSON.stringify(f) === texto)
    if (igual) return igual[0]
    const codigo = `ABCD234${5 + this.enviadas.size}`
    this.enviadas.set(codigo, JSON.parse(texto))
    return codigo
  }

  async abrir(codigo: string) {
    await this.rede()
    if (!this.enviadas.has(codigo)) throw new ErroFichas('inexistente')
    return structuredClone(this.enviadas.get(codigo))
  }

  async apagar(codigo: string) {
    await this.rede()
    this.enviadas.delete(codigo)
  }
}
