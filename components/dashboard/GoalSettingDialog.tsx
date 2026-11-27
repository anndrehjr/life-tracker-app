"use client"

import { useState } from "react"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2 } from "lucide-react"
import { updateMetaPeso } from "@/lib/api-client"

interface GoalSettingDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  pesoMetaAtual: number | null
  onSaved: () => void
}

export function GoalSettingDialog({ open, onOpenChange, pesoMetaAtual, onSaved }: GoalSettingDialogProps) {
  const [valor, setValor] = useState(pesoMetaAtual !== null ? String(pesoMetaAtual) : "")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave() {
    const peso = parseFloat(valor.replace(",", "."))
    if (!peso || peso <= 0) {
      setError("Informe um peso válido")
      return
    }
    setLoading(true)
    setError(null)
    try {
      await updateMetaPeso(peso)
      onSaved()
      onOpenChange(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível salvar a meta")
    } finally {
      setLoading(false)
    }
  }

  async function handleRemove() {
    setLoading(true)
    setError(null)
    try {
      await updateMetaPeso(null)
      onSaved()
      onOpenChange(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível remover a meta")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Meta de peso</DialogTitle>
          <DialogDescription>
            O dashboard usa isso pra calcular seu progresso e projetar quando você deve chegar lá, com base na sua tendência recente.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="peso-meta">Peso alvo (kg)</Label>
          <Input
            id="peso-meta"
            inputMode="decimal"
            autoFocus
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            disabled={loading}
            placeholder="Ex: 75"
          />
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
        <DialogFooter className="gap-2 sm:gap-2">
          {pesoMetaAtual !== null && (
            <Button type="button" variant="outline" onClick={handleRemove} disabled={loading}>
              Remover meta
            </Button>
          )}
          <Button type="button" onClick={handleSave} disabled={loading || !valor}>
            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
