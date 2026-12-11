import { contaFalsaAtiva } from './conta'
import { MemoriaRepositorio, type RepositorioNuvem } from './repositorio'
import { SupabaseRepositorio } from './repositorioSupabase'
import { supabase } from './supabase'

let atual: RepositorioNuvem | null = null

export function repositorio(): RepositorioNuvem {
  atual ??= contaFalsaAtiva() ? new MemoriaRepositorio() : new SupabaseRepositorio(supabase())
  return atual
}
