import { describe, expect, it } from 'vitest'
import type { User } from '@supabase/supabase-js'
import { paraUsuario } from '@/nuvem/conta'
import { MENSAGENS_DE_ERRO, mensagemDoErro } from '@/nuvem/erros'

describe('mensagens de erro da conta', () => {
  it.each([
    [{ code: 'invalid_credentials' }, MENSAGENS_DE_ERRO.credenciais],
    [{ code: 'user_already_exists' }, MENSAGENS_DE_ERRO.emailEmUso],
    [{ code: 'email_exists' }, MENSAGENS_DE_ERRO.emailEmUso],
    [{ code: 'weak_password' }, MENSAGENS_DE_ERRO.senhaFraca],
    [{ name: 'AuthRetryableFetchError', status: 0 }, MENSAGENS_DE_ERRO.semInternet],
    [new TypeError('Failed to fetch'), MENSAGENS_DE_ERRO.semInternet],
    [{ code: 'over_request_rate_limit', status: 429 }, MENSAGENS_DE_ERRO.muitasTentativas],
    [{ code: 'qualquer' }, MENSAGENS_DE_ERRO.outro],
    [
      new Error('Google Cloud OAuth is not configured for this installed build'),
      MENSAGENS_DE_ERRO.googleRecusou,
    ],
    [
      new Error('Google Sign-In failed: No credentials available'),
      MENSAGENS_DE_ERRO.semContaGoogle,
    ],
  ])('%o vira a mensagem certa', (erro, esperado) => {
    expect(mensagemDoErro(erro)).toBe(esperado)
  })

  it('cancelar o login não mostra nada', () => {
    expect(mensagemDoErro(new Error('User cancelled the sign-in flow'))).toBeNull()
  })
})

describe('usuário da conta', () => {
  const base = { id: 'u1', app_metadata: {}, user_metadata: {}, aud: '', created_at: '' }

  it('usa o nome e a foto do Google', () => {
    const u = paraUsuario({
      ...base,
      email: 'ana@gmail.com',
      app_metadata: { provider: 'google' },
      user_metadata: { full_name: 'Ana Souza', avatar_url: 'https://foto' },
    } as User)
    expect(u).toEqual({
      uid: 'u1',
      nome: 'Ana Souza',
      email: 'ana@gmail.com',
      foto: 'https://foto',
      provedor: 'google',
    })
  })

  it('conta sem nome usa o começo do e-mail', () => {
    const u = paraUsuario({ ...base, email: 'treinador.dan@gmail.com' } as User)
    expect(u.nome).toBe('treinador.dan')
    expect(u.provedor).toBe('email')
  })
})
