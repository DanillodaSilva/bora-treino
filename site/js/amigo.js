const status = document.querySelector('[data-status]')

function ler() {
  const texto = location.hash.slice(1).replace(/[\s-]/g, '').toUpperCase()
  return /^[A-Z2-9]{8}$/.test(texto) ? texto : null
}

function mostrar() {
  const codigo = ler()
  for (const el of document.querySelectorAll('[data-etapa]'))
    el.hidden = el.dataset.etapa !== (codigo ? 'convite' : 'sem-codigo')
  if (!codigo) return
  document.querySelector('[data-abrir]').href = `bora://amigo/${codigo}`
  document.querySelector('[data-codigo]').textContent = `${codigo.slice(0, 4)}-${codigo.slice(4)}`
}

document.querySelector('[data-copiar]').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(ler())
    status.textContent = 'Código copiado.'
  } catch {
    status.textContent = 'Não deu para copiar. Anote o código.'
  }
})
window.addEventListener('hashchange', mostrar)
mostrar()
