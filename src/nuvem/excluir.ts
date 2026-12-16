import { apagarFotosDaConta } from '@/db/fotos'
import { reautenticar, sairDoLogin, type Usuario } from './conta'
import { repositorio } from './nuvem'
import type { RepositorioNuvem } from './repositorio'
import { limparLocal } from './sair'

export interface DependenciasExclusao {
  repo?: RepositorioNuvem
  reautenticar?: (usuario: Usuario, senha: string | null) => Promise<void>
  sair?: () => Promise<void>
}

export async function excluirConta(
  usuario: Usuario,
  senha: string | null,
  deps: DependenciasExclusao = {},
): Promise<void> {
  await (deps.reautenticar ?? reautenticar)(usuario, senha)
  await (deps.repo ?? repositorio()).apagarTudo(usuario.uid)
  await apagarFotosDaConta(usuario.uid)
  await (deps.sair ?? sairDoLogin)()
  await limparLocal()
}
