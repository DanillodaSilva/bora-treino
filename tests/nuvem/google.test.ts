import { beforeEach, describe, expect, it, vi } from 'vitest'

const social = vi.hoisted(() => ({ initialize: vi.fn(), login: vi.fn(), logout: vi.fn() }))
const auth = vi.hoisted(() => ({ signInWithIdToken: vi.fn() }))

vi.mock('@capgo/capacitor-social-login', () => ({ SocialLogin: social }))
vi.mock('@capacitor/core', async (original) => ({
  ...(await original<typeof import('@capacitor/core')>()),
  Capacitor: { isNativePlatform: () => true },
}))
vi.mock('@/nuvem/supabase', () => ({ nuvemConfigurada: true, supabase: () => ({ auth }) }))

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  social.initialize.mockResolvedValue(undefined)
  social.login.mockResolvedValue({ result: { idToken: 'token-do-google' } })
  auth.signInWithIdToken.mockResolvedValue({ error: null })
})

const entrar = async () => (await import('@/nuvem/conta')).entrarComGoogle()

describe('login com Google no celular', () => {
  it('não pede permissões extras, que o plugin recusa nesta atividade', async () => {
    await entrar()
    expect(social.login.mock.calls[0][0].options).not.toHaveProperty('scopes')
    expect(social.initialize.mock.calls[0][0].google.skipAuthOnlyAuthorizationAfterSignIn).toBe(
      true,
    )
  })

  it('manda o resumo do código ao Google e o original ao Supabase', async () => {
    await entrar()
    const { nonce: hash } = social.login.mock.calls[0][0].options
    const { nonce, token } = auth.signInWithIdToken.mock.calls[0][0]
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce))
    const hex = [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')
    expect(hex).toBe(hash)
    expect(token).toBe('token-do-google')
  })

  it('tenta preparar de novo depois de uma falha', async () => {
    social.initialize.mockRejectedValueOnce(new Error('falhou'))
    const { entrarComGoogle } = await import('@/nuvem/conta')
    await expect(entrarComGoogle()).rejects.toThrow('falhou')
    await entrarComGoogle()
    expect(auth.signInWithIdToken).toHaveBeenCalledTimes(1)
  })
})
