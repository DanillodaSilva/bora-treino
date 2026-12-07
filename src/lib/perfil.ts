import { z } from 'zod'
import { hojeISO } from '@/dominio/datas'
import type { Experiencia, Objetivo } from '@/tipos'

export const OBJETIVOS: { valor: Objetivo; titulo: string; texto: string }[] = [
  { valor: 'hipertrofia', titulo: 'Hipertrofia', texto: 'Ganhar músculo' },
  { valor: 'forca', titulo: 'Força', texto: 'Levantar mais peso' },
  { valor: 'emagrecimento', titulo: 'Emagrecimento', texto: 'Perder gordura' },
  { valor: 'condicionamento', titulo: 'Condicionamento', texto: 'Mais fôlego e energia' },
  { valor: 'saude', titulo: 'Saúde', texto: 'Me mexer e me sentir bem' },
]

export const EXPERIENCIAS: { valor: Experiencia; titulo: string }[] = [
  { valor: 'iniciante', titulo: 'Iniciante' },
  { valor: 'intermediario', titulo: 'Intermediário' },
  { valor: 'avancado', titulo: 'Avançado' },
]

export const esquemaPerfil = z.object({
  nome: z.string().trim().min(1, 'Como você se chama?').max(40, 'Use até 40 letras'),
  nascimento: z
    .string()
    .refine(
      (v) => v === '' || (v >= '1920-01-01' && v <= hojeISO()),
      'Confira a data de nascimento',
    ),
  alturaCm: z
    .number({ error: 'Informe sua altura' })
    .min(120, 'Entre 120 e 230 cm')
    .max(230, 'Entre 120 e 230 cm'),
  pesoMetaKg: z.number().min(30, 'Entre 30 e 300 kg').max(300, 'Entre 30 e 300 kg').nullable(),
  objetivo: z.enum(['hipertrofia', 'forca', 'emagrecimento', 'condicionamento', 'saude'], {
    error: 'Escolha um objetivo',
  }),
  diasPorSemana: z.number().int().min(1).max(7),
  experiencia: z.enum(['iniciante', 'intermediario', 'avancado']),
  nomeMascote: z.string().trim().min(1, 'Dê um nome para a mascote').max(20, 'Use até 20 letras'),
})

export const esquemaPeso = z
  .number({ error: 'Informe seu peso' })
  .min(30, 'Entre 30 e 300 kg')
  .max(300, 'Entre 30 e 300 kg')
