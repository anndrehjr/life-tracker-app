"use client"

import { useEffect } from "react"

export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Falha em registrar o SW não deve derrubar o app — só perde a instalabilidade.
    })
  }, [])
  return null
}
