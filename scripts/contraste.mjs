import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/styles/index.css', import.meta.url), 'utf8')

function lerBloco(seletor) {
  const inicio = css.indexOf(`${seletor} {`)
  if (inicio < 0) throw new Error(`Bloco ${seletor} não encontrado`)
  const fim = css.indexOf('\n}', inicio)
  const vars = {}
  for (const [, nome, valor] of css.slice(inicio, fim).matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    vars[nome] = valor.trim()
  }
  return vars
}

const claro = lerBloco(':root')
const escuro = { ...claro, ...lerBloco('.dark') }

function resolver(vars, valor) {
  const ref = /^var\((--[\w-]+)\)$/.exec(valor)
  if (!ref) return valor
  const proximo = vars[ref[1]]
  if (!proximo) throw new Error(`Token ${ref[1]} não definido`)
  return resolver(vars, proximo)
}

function luminancia(hex) {
  const n = hex.replace('#', '')
  const canais = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255)
  const [r, g, b] = canais.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contraste(a, b) {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

const TEXTO = 4.5
const BORDA = 3

const pares = [
  ['claro', 'texto escuro sobre laranja-500', '--primary-foreground', '--primary', TEXTO],
  ['claro', 'texto sobre fundo', '--foreground', '--background', TEXTO],
  ['claro', 'muted sobre card', '--muted-foreground', '--card', TEXTO],
  ['claro', 'muted sobre card-2', '--muted-foreground', '--card-2', TEXTO],
  ['claro', 'laranja-700 sobre card', '--accent-text', '--card', TEXTO],
  ['claro', 'sucesso sobre card', '--sucesso', '--card', TEXTO],
  ['claro', 'recorde sobre card', '--recorde', '--card', TEXTO],
  ['claro', 'info sobre card', '--info', '--card', TEXTO],
  ['claro', 'perigo sobre card', '--perigo', '--card', TEXTO],
  ['claro', 'borda de campo sobre card', '--input', '--card', BORDA],
  ['escuro', 'texto escuro sobre laranja-500', '--primary-foreground', '--primary', TEXTO],
  ['escuro', 'texto sobre fundo', '--foreground', '--background', TEXTO],
  ['escuro', 'muted sobre card', '--muted-foreground', '--card', TEXTO],
  ['escuro', 'muted sobre card-2', '--muted-foreground', '--card-2', TEXTO],
  ['escuro', 'laranja-400 sobre fundo', '--accent-text', '--background', TEXTO],
  ['escuro', 'laranja-400 sobre card', '--accent-text', '--card', TEXTO],
  ['escuro', 'sucesso sobre card', '--sucesso', '--card', TEXTO],
  ['escuro', 'recorde sobre card', '--recorde', '--card', TEXTO],
  ['escuro', 'info sobre card', '--info', '--card', TEXTO],
  ['escuro', 'perigo sobre card', '--perigo', '--card', TEXTO],
  ['escuro', 'borda de campo sobre card', '--input', '--card', BORDA],
]

let falhas = 0
for (const [tema, nome, frente, fundo, minimo] of pares) {
  const vars = tema === 'claro' ? claro : escuro
  const valor = contraste(resolver(vars, vars[frente]), resolver(vars, vars[fundo]))
  const ok = valor >= minimo
  if (!ok) falhas++
  const texto = valor.toFixed(2).replace('.', ',')
  console.log(
    `${ok ? 'ok   ' : 'FALHA'} ${tema.padEnd(6)} ${nome.padEnd(32)} ${texto} (mín. ${minimo})`,
  )
}

if (falhas) {
  console.error(`\n${falhas} par(es) abaixo do mínimo.`)
  process.exit(1)
}
console.log('\nContraste aprovado.')
