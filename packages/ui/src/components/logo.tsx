import { cn } from '../lib/utils'

/** El latido de Pulsso: siempre luz sobre espacio, igual que el icono de la app */
export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="grid size-8 place-items-center rounded-lg bg-space text-beacon ring-1 ring-white/10">
        <svg
          viewBox="0 0 24 24"
          className="size-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M3 12h4l3-8 4 16 3-8h4" />
        </svg>
      </div>
      <span className="font-display text-[15px] font-medium">Pulsso</span>
    </div>
  )
}
