import type { ModalityFieldDef } from "@/lib/workout-modalities"

interface ModalityFieldsFormProps {
  campos: ModalityFieldDef[]
  values: Record<string, string>
  onChange: (key: string, value: string) => void
}

// Renderiza os campos dinâmicos de uma modalidade (distância, terreno,
// estilo de nado etc.) — usado tanto no template (valores padrão) quanto,
// no Estágio 3, no registro da sessão do dia. Um lugar só, evita duas
// implementações divergentes dos mesmos campos.
export function ModalityFieldsForm({ campos, values, onChange }: ModalityFieldsFormProps) {
  if (campos.length === 0) return null

  return (
    <div className="grid grid-cols-2 gap-4">
      {campos.map((campo) => (
        <div key={campo.key} className={campo.tipo === "text" ? "col-span-2" : undefined}>
          <label className="text-sm text-muted-foreground block mb-2">
            {campo.label}
            {campo.opcional && <span className="text-xs"> (opcional)</span>}
          </label>
          {campo.tipo === "select" ? (
            <select
              value={values[campo.key] ?? ""}
              onChange={(e) => onChange(campo.key, e.target.value)}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg"
            >
              <option value="">Selecione</option>
              {campo.opcoes?.map((op) => (
                <option key={op.value} value={op.value}>{op.label}</option>
              ))}
            </select>
          ) : (
            <div className="relative">
              <input
                type={campo.tipo === "number" ? "number" : "text"}
                value={values[campo.key] ?? ""}
                onChange={(e) => onChange(campo.key, e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg"
              />
              {campo.unidade && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm pointer-events-none">
                  {campo.unidade}
                </span>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
