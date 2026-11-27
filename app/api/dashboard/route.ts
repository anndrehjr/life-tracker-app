import { NextResponse } from 'next/server'
import { n, withTenant } from '@/lib/db'
import { calculateBMI, calculateStreak, calculateTrend, projetarDiasParaMeta } from '@/lib/metabolism'

interface PesoRow { data: string; peso: number | null }

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

// Acha o peso registrado mais próximo (no mesmo dia ou antes) de N dias atrás
// a partir da data mais recente — usado pra variação semanal/mensal.
function pesoNDiasAntes(historico: { data: string; peso: number }[], dataRef: string, dias: number): number | null {
  const alvo = new Date(dataRef + 'T00:00:00Z')
  alvo.setUTCDate(alvo.getUTCDate() - dias)
  const alvoISO = toISODate(alvo)
  let candidato: { data: string; peso: number } | null = null
  for (const p of historico) {
    if (p.data <= alvoISO && (!candidato || p.data > candidato.data)) candidato = p
  }
  return candidato ? candidato.peso : null
}

export async function GET(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })

  try {
    const { registros, metabolismo } = await withTenant(tenantId, async (client) => {
      const { rows: registros } = await client.query<PesoRow>(
        'SELECT data::text as data, peso FROM registros_diarios WHERE tenant_id = $1 ORDER BY data ASC',
        [tenantId]
      )
      const { rows: metabRows } = await client.query(
        'SELECT altura, peso_meta FROM metabolismo_usuario WHERE tenant_id = $1',
        [tenantId]
      )
      return { registros, metabolismo: metabRows[0] ?? null }
    })

    const todasDatas = registros.map((r) => r.data)
    const pesos = registros
      .filter((r): r is PesoRow & { peso: number } => r.peso !== null)
      .map((r) => ({ data: r.data, peso: n(r.peso) }))

    const hojeISO = toISODate(new Date())
    const streak = calculateStreak(todasDatas, hojeISO)

    // Maior streak já alcançada e maior perda de peso já alcançada — usadas
    // pras conquistas. Calculadas a partir do histórico real, não guardadas
    // à parte, pra nunca inventar uma conquista que não aconteceu de fato.
    let maiorStreak = 0
    {
      const unicas = Array.from(new Set(todasDatas)).sort()
      let atual = 0
      let anterior: string | null = null
      for (const d of unicas) {
        if (anterior) {
          const diffDias = (new Date(d + 'T00:00:00Z').getTime() - new Date(anterior + 'T00:00:00Z').getTime()) / 86400000
          atual = diffDias === 1 ? atual + 1 : 1
        } else {
          atual = 1
        }
        maiorStreak = Math.max(maiorStreak, atual)
        anterior = d
      }
    }

    const pesoAtualRow = pesos.length ? pesos[pesos.length - 1] : null
    const pesoAtual = pesoAtualRow?.peso ?? null
    const pesoInicial = pesos.length ? pesos[0].peso : null
    const menorPesoAlcancado = pesos.length ? Math.min(...pesos.map((p) => p.peso)) : null

    const variacaoAnterior =
      pesos.length >= 2 ? Math.round((pesoAtual! - pesos[pesos.length - 2].peso) * 100) / 100 : null
    const pesoSemanaAtras = pesoAtualRow ? pesoNDiasAntes(pesos, pesoAtualRow.data, 7) : null
    const pesoMesAtras = pesoAtualRow ? pesoNDiasAntes(pesos, pesoAtualRow.data, 30) : null

    const altura = metabolismo?.altura ? n(metabolismo.altura) : null
    const pesoMeta = metabolismo?.peso_meta !== undefined && metabolismo?.peso_meta !== null ? n(metabolismo.peso_meta) : null

    const { kgPorSemana } = calculateTrend(pesos.slice(-30))
    const projecaoDias = pesoAtual !== null && pesoMeta !== null ? projetarDiasParaMeta(pesoAtual, pesoMeta, kgPorSemana) : null

    let percentualProgresso: number | null = null
    if (pesoAtual !== null && pesoMeta !== null && pesoInicial !== null && pesoInicial !== pesoMeta) {
      const total = Math.abs(pesoMeta - pesoInicial)
      const feito = Math.abs(pesoAtual - pesoInicial)
      percentualProgresso = Math.max(0, Math.min(100, Math.round((feito / total) * 100)))
    }

    const maiorPerdaKg = pesoInicial !== null && menorPesoAlcancado !== null
      ? Math.round((pesoInicial - menorPesoAlcancado) * 100) / 100
      : 0

    const conquistas = [
      { id: 'streak_7', titulo: '7 dias seguidos', descricao: 'Registrou dados por 7 dias consecutivos', atingida: maiorStreak >= 7 },
      { id: 'streak_30', titulo: '30 dias seguidos', descricao: 'Um mês inteiro de constância', atingida: maiorStreak >= 30 },
      { id: 'streak_100', titulo: '100 dias seguidos', descricao: 'Hábito consolidado', atingida: maiorStreak >= 100 },
      { id: 'perda_1kg', titulo: '-1 kg', descricao: 'Primeiro quilo de resultado', atingida: maiorPerdaKg >= 1 },
      { id: 'perda_5kg', titulo: '-5 kg', descricao: 'Progresso visível', atingida: maiorPerdaKg >= 5 },
      { id: 'perda_10kg', titulo: '-10 kg', descricao: 'Transformação real', atingida: maiorPerdaKg >= 10 },
    ]

    return NextResponse.json({
      temRegistros: registros.length > 0,
      temPerfilMetabolismo: !!metabolismo,
      pesoAtual,
      dataUltimoPeso: pesoAtualRow?.data ?? null,
      variacaoAnterior,
      variacaoSemana: pesoSemanaAtras !== null && pesoAtual !== null ? Math.round((pesoAtual - pesoSemanaAtras) * 100) / 100 : null,
      variacaoMes: pesoMesAtras !== null && pesoAtual !== null ? Math.round((pesoAtual - pesoMesAtras) * 100) / 100 : null,
      pesoInicial,
      pesoPerdidoDesdeInicio: pesoInicial !== null && pesoAtual !== null ? Math.round((pesoInicial - pesoAtual) * 100) / 100 : null,
      streak,
      maiorStreak,
      imc: pesoAtual !== null && altura ? calculateBMI(pesoAtual, altura) : null,
      meta: { pesoMeta, percentualProgresso, projecaoDias },
      historico: pesos.slice(-90),
      conquistas,
    })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Erro ao montar o dashboard' }, { status: 500 })
  }
}
