/** Text logo: a pink "P" tile followed by "Pletl Pack". The favicon uses the same tile. */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        aria-hidden="true"
        className="grid size-9 place-items-center rounded-[10px] bg-brand text-[19px] font-extrabold leading-none text-white shadow-sm shadow-brand/30"
      >
        P
      </span>
      <span className={`text-[19px] font-extrabold tracking-tight text-ink ${compact ? 'max-[379px]:sr-only' : ''}`}>
        Pletl<span className="text-brand"> Pack</span>
      </span>
    </span>
  )
}
