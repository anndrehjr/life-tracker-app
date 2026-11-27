import { WifiOff } from "lucide-react"

export const metadata = { title: "Sem conexão — Life Tracker" }

export default function OfflinePage() {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-sm text-center">
        <div className="mb-4 inline-flex p-3 rounded-xl bg-muted/50">
          <WifiOff className="w-6 h-6 text-muted-foreground" />
        </div>
        <h1 className="text-xl font-bold mb-2">Sem conexão</h1>
        <p className="text-sm text-muted-foreground">
          Não foi possível conectar ao Life Tracker. Verifique sua internet — seus dados ficam
          salvos no servidor e voltam a sincronizar assim que a conexão for restabelecida.
        </p>
      </div>
    </main>
  )
}
