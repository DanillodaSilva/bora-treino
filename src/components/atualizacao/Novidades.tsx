import { Check } from 'lucide-react'

export function Novidades({ frases }: { frases: string[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {frases.map((frase) => (
        <li key={frase} className="flex items-start gap-2 text-body">
          <Check className="mt-0.5 size-5 shrink-0 text-sucesso" aria-hidden />
          <span className="min-w-0 break-words">{frase}</span>
        </li>
      ))}
    </ul>
  )
}
