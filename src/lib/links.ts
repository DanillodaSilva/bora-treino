export const SITE = 'https://bora-app-treino.vercel.app'

export const LINKS = {
  privacidade: `${SITE}/privacidade`,
  termos: `${SITE}/termos`,
  excluirConta: `${SITE}/excluir-conta`,
  redefinirSenha: `${SITE}/redefinir-senha`,
} as const

export const linkDoConvite = (codigo: string) => `${SITE}/amigo#${codigo}`

export const linkDaFicha = (codigo: string) => `${SITE}/ficha#${codigo}`

export async function abrirLink(url: string): Promise<void> {
  const { Browser } = await import('@capacitor/browser')
  await Browser.open({ url })
}
