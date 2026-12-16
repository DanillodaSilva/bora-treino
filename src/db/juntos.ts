import { hojeISO } from '@/dominio/datas'
import { diasTreinados } from '@/dominio/estatisticas'
import {
  cumpriDesafio,
  desafioFechado,
  type Desafio,
  diasPorSemana,
  faseDoDesafio,
  novosBonus,
} from '@/dominio/juntos'
import { db } from './banco'

export async function conferirJuntos(sumiram: Desafio[] = []): Promise<void> {
  await db.transaction('rw', db.perfil, db.sessoes, db.amigos, async () => {
    const [perfil, guardado] = await Promise.all([db.perfil.get('perfil'), db.amigos.get('amigos')])
    if (!perfil || !guardado) return
    const hoje = hojeISO()
    const treinados = diasTreinados(await db.sessoes.toArray())
    const { desafios, combinados } = guardado.juntos ?? { desafios: [], combinados: [] }
    const finais = Object.fromEntries(
      desafios
        .filter((d) => d.aceito && desafioFechado(d, hoje))
        .map((d) => [
          d.id,
          guardado.finais?.[d.id] ??
            diasPorSemana(d, treinados).map((n, i) => Math.max(n, d.meusDias[i] ?? 0)),
        ]),
    )
    if (JSON.stringify(finais) !== JSON.stringify(guardado.finais ?? {}))
      await db.amigos.update('amigos', { finais })

    const antes = perfil.desafiosCumpridos ?? []
    const minhasDe = (d: Desafio) =>
      guardado.finais?.[d.id] ?? finais[d.id] ?? diasPorSemana(d, treinados)
    const prontos = [...desafios.filter((d) => faseDoDesafio(d, hoje) === 'terminado'), ...sumiram]
    const cumpridos = prontos
      .filter((d) => cumpriDesafio(d, minhasDe(d)))
      .map((d) => d.id)
      .filter((id) => !antes.includes(id))
    const bonus = novosBonus(combinados, perfil.bonusJuntos, hoje)
    if (!cumpridos.length && !bonus.length) return
    await db.perfil.update('perfil', {
      ...(cumpridos.length && { desafiosCumpridos: [...antes, ...cumpridos] }),
      ...(bonus.length && { bonusJuntos: [...(perfil.bonusJuntos ?? []), ...bonus] }),
    })
  })
}

export async function dispensarJuntos(id: string): Promise<void> {
  await db.transaction('rw', db.amigos, async () => {
    const guardado = await db.amigos.get('amigos')
    if (!guardado || guardado.dispensados?.includes(id)) return
    await db.amigos.update('amigos', { dispensados: [...(guardado.dispensados ?? []), id] })
  })
}
