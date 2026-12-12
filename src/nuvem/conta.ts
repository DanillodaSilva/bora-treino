import { Capacitor } from '@capacitor/core'
import type { User } from '@supabase/supabase-js'
import { create } from 'zustand'
import { nuvemConfigurada, supabase } from './supabase'

export interface Usuario {
  uid: string
  nome: string
  email: string
  foto: string | null
  provedor: 'google' | 'email'
}

export type EstadoConta =
  | { estado: 'carregando'; usuario: null }
  | { estado: 'fora'; usuario: null }
  | { estado: 'dentro'; usuario: Usuario }

export const useConta = create<EstadoConta>(() => ({ estado: 'carregando', usuario: null }))

function texto(valor: unknown): string | null {
  return typeof valor === 'string' && valor.trim() ? valor.trim() : null
}

export function paraUsuario(user: User): Usuario {
  const meta = user.user_metadata ?? {}
  const email = user.email ?? ''
  return {
    uid: user.id,
    nome: texto(meta.nome) ?? texto(meta.full_name) ?? texto(meta.name) ?? email.split('@')[0],
    email,
    foto: texto(meta.avatar_url) ?? texto(meta.picture),
    provedor: user.app_metadata?.provider === 'google' ? 'google' : 'email',
  }
}

const CONTA_FALSA: Usuario = {
  uid: 'conta-falsa',
  nome: 'Dan',
  email: 'dan@exemplo.com',
  foto: null,
  provedor: 'google',
}

export function contaFalsaAtiva(): boolean {
  if (!import.meta.env.DEV || typeof location === 'undefined') return false
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return false
  const pedida = new URLSearchParams(location.search).get('contaFalsa')
  if (pedida !== null) sessionStorage.setItem('bora-conta-falsa', pedida)
  return sessionStorage.getItem('bora-conta-falsa') === '1'
}

function sessaoGuardada(): EstadoConta {
  try {
    const salvo = JSON.parse(localStorage.getItem('bora-conta') ?? 'null') as {
      user?: User
    } | null
    if (salvo?.user) return { estado: 'dentro', usuario: paraUsuario(salvo.user) }
  } catch {
    /* sessão guardada ilegível */
  }
  return { estado: 'fora', usuario: null }
}

let iniciada = false

export function iniciarConta(): void {
  if (iniciada) return
  iniciada = true
  if (contaFalsaAtiva()) {
    useConta.setState({ estado: 'dentro', usuario: CONTA_FALSA })
    return
  }
  if (!nuvemConfigurada) {
    useConta.setState({ estado: 'fora', usuario: null })
    return
  }
  setTimeout(() => {
    if (useConta.getState().estado === 'carregando') useConta.setState(sessaoGuardada())
  }, 3000)
  supabase().auth.onAuthStateChange((_evento, sessao) => {
    useConta.setState(
      sessao?.user
        ? { estado: 'dentro', usuario: paraUsuario(sessao.user) }
        : { estado: 'fora', usuario: null },
    )
  })
}

function hex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

let googlePronto: Promise<void> | null = null

async function prepararGoogle() {
  const { SocialLogin } = await import('@capgo/capacitor-social-login')
  googlePronto ??= SocialLogin.initialize({
    google: {
      webClientId: import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID,
      mode: 'online',
      skipAuthOnlyAuthorizationAfterSignIn: true,
    },
  }).catch((e) => {
    googlePronto = null
    throw e
  })
  await googlePronto
  return SocialLogin
}

export async function entrarComGoogle(): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    const { error } = await supabase().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: location.origin },
    })
    if (error) throw error
    return
  }
  const SocialLogin = await prepararGoogle()
  const bruto = crypto.randomUUID()
  const hash = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(bruto)))
  const { result } = await SocialLogin.login({
    provider: 'google',
    options: { nonce: hash },
  })
  const idToken = 'idToken' in result ? result.idToken : null
  if (!idToken) throw new Error('Login com Google sem token.')
  const { error } = await supabase().auth.signInWithIdToken({
    provider: 'google',
    token: idToken,
    nonce: bruto,
  })
  if (error) throw error
}

export async function criarConta(nome: string, email: string, senha: string): Promise<void> {
  const { error } = await supabase().auth.signUp({
    email: email.trim(),
    password: senha,
    options: { data: { nome: nome.trim() } },
  })
  if (error) throw error
}

export async function entrarComEmail(email: string, senha: string): Promise<void> {
  const { error } = await supabase().auth.signInWithPassword({
    email: email.trim(),
    password: senha,
  })
  if (error) throw error
}

export async function esqueciSenha(email: string, redirecionar: string): Promise<void> {
  const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), {
    redirectTo: redirecionar,
  })
  if (error && error.status !== 429 && error.name !== 'AuthApiError') throw error
}

export class ContaDiferente extends Error {
  constructor() {
    super('Escolha a mesma conta do Google.')
  }
}

export async function reautenticar(usuario: Usuario, senha: string | null): Promise<void> {
  if (contaFalsaAtiva()) return
  if (usuario.provedor === 'email') {
    await entrarComEmail(usuario.email, senha ?? '')
    return
  }
  if (!Capacitor.isNativePlatform()) return
  await entrarComGoogle()
  const { data } = await supabase().auth.getUser()
  if (data.user?.id !== usuario.uid) {
    await sairDoLogin()
    throw new ContaDiferente()
  }
}

export async function sairDoLogin(): Promise<void> {
  if (contaFalsaAtiva()) {
    sessionStorage.removeItem('bora-conta-falsa')
    useConta.setState({ estado: 'fora', usuario: null })
    return
  }
  if (Capacitor.isNativePlatform()) {
    try {
      const SocialLogin = await prepararGoogle()
      await SocialLogin.logout({ provider: 'google' })
    } catch {
      /* sem sessão do Google */
    }
  }
  await supabase().auth.signOut({ scope: 'local' })
}
