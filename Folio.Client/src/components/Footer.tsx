export function Footer() {
  return (
    <footer className="flex flex-none items-center justify-center gap-[5px] border-t border-[rgba(255,255,255,0.1)] px-4 py-[5px] text-[11px] text-(--ui-text-dim) in-data-[theme=light]:border-[rgba(15,23,42,0.12)]">
      <span>© {new Date().getFullYear()}</span>
      <span className="[font-family:var(--ui-font-signature)] text-[13px] tracking-[0.01em]">
        Folio
      </span>
    </footer>
  )
}
