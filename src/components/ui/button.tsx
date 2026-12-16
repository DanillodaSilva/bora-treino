import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { motion, type HTMLMotionProps } from 'motion/react'
import { mola } from '@/app/movimento'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-botao font-bold whitespace-nowrap outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground',
        secondary: 'bg-card-2 text-foreground',
        outline: 'border border-input bg-transparent text-foreground',
        ghost: 'bg-transparent text-foreground',
        link: 'bg-transparent text-accent-text underline-offset-4',
        destructive: 'bg-perigo text-white dark:text-[#0E0E11]',
        sucesso: 'bg-sucesso text-white dark:text-[#0E0E11]',
      },
      size: {
        default: 'h-12 px-5 text-body',
        lg: 'h-13 px-6 text-heading',
        sm: "relative h-10 px-4 text-label after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']",
        icon: 'size-12',
        'icon-sm': 'size-10',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

type ButtonProps = Omit<HTMLMotionProps<'button'>, 'ref'> &
  VariantProps<typeof buttonVariants> & { ref?: React.Ref<HTMLButtonElement> }

function Button({ className, variant, size, type = 'button', ...props }: ButtonProps) {
  return (
    <motion.button
      data-slot="button"
      type={type}
      whileTap={{ scale: 0.97 }}
      transition={mola}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
