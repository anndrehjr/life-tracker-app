export function highlightMatch(text: string, term: string) {
  if (!term.trim()) return text
  const regex = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi")
  const parts = text.split(regex)
  return parts.map((part, i) =>
    part.toLowerCase() === term.toLowerCase() ? (
      <span key={i} className="bg-orange-500/30 text-orange-500 font-semibold">
        {part}
      </span>
    ) : (
      part
    )
  )
}
