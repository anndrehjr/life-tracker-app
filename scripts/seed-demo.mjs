#!/usr/bin/env node
/**
 * Dados de DEMONSTRAÇÃO (100% fictícios) pela API pública, como o próprio app faz.
 *   MASTER_EMAIL=... MASTER_PASSWORD=... node scripts/seed-demo.mjs [http://localhost:3000]
 * Cria o cliente "Academia Exemplo" com a usuária fictícia demo@exemplo.local e ~3 semanas de
 * peso, nutrição, treinos e suplementos. Recusa qualquer endereço que não seja local.
 */
import { writeFileSync } from 'node:fs'

const base = process.argv[2] ?? 'http://localhost:3000'
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) throw new Error('Recuso semear fora do computador local.')
const { MASTER_EMAIL, MASTER_PASSWORD } = process.env
if (!MASTER_EMAIL || !MASTER_PASSWORD) throw new Error('Defina MASTER_EMAIL e MASTER_PASSWORD (conta criada com npm run create-master).')
const DEMO = { email: 'demo@exemplo.local', senha: 'Demo-Fitness-2026!', nome: 'Alice Demonstração' }

// O app limita 60 gravações por minuto por usuário; o seed espera ~1,1 s entre gravações.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function jar() {
  const cookies = new Map()
  const call = async (method, path, body) => {
    if (method !== 'GET') await sleep(1100)
    const res = await fetch(base + path, {
      method,
      headers: { 'content-type': 'application/json', origin: base, cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join('; ') },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const [pair] = c.split(';')
      const i = pair.indexOf('=')
      cookies.set(pair.slice(0, i), pair.slice(i + 1))
    }
    let json = null
    try { json = await res.json() } catch { /* sem corpo */ }
    return { status: res.status, body: json }
  }
  return { get: (p) => call('GET', p), post: (p, b) => call('POST', p, b ?? {}), put: (p, b) => call('PUT', p, b) }
}
const must = (r, ok, what) => {
  if (!ok.includes(r.status)) throw new Error(`${what}: HTTP ${r.status} ${JSON.stringify(r.body)}`)
  return r.body
}
const tolerate = (r, what) => {
  if (![200, 201, 409].includes(r.status)) throw new Error(`${what}: HTTP ${r.status} ${JSON.stringify(r.body)}`)
}

const master = jar()
must(await master.post('/api/auth/login', { email: MASTER_EMAIL, password: MASTER_PASSWORD }), [200], 'login do master')
const tenants = must(await master.get('/api/master/tenants'), [200], 'clientes')
if (!tenants.some((t) => t.nome === 'Academia Exemplo')) {
  must(await master.post('/api/master/tenants', { nome: 'Academia Exemplo', adminNome: DEMO.nome, adminEmail: DEMO.email, adminSenha: DEMO.senha }), [201], 'criar cliente')
}

const u = jar()
must(await u.post('/api/auth/login', { email: DEMO.email, password: DEMO.senha }), [200], 'login da usuária demo')
must(await u.put('/api/user-data/metabolism', { peso: 68, altura: 168, idade: 29, sexo: 'feminino', nivel_atividade: 'moderado', tmb: 1420, tdee: 2200 }), [200], 'metabolismo')

const alimentos = [
  ['Arroz integral cozido', 124, 2.6, 25.8, 1.0, 'Carboidratos'],
  ['Peito de frango grelhado', 159, 32, 0, 3.2, 'Proteínas'],
  ['Ovo cozido', 146, 13.3, 0.6, 9.5, 'Proteínas'],
  ['Banana prata', 98, 1.3, 26, 0.1, 'Frutas'],
  ['Aveia em flocos', 394, 13.9, 66.6, 8.5, 'Carboidratos'],
  ['Iogurte natural', 51, 4.1, 5.2, 1.5, 'Laticínios'],
  ['Feijão carioca cozido', 76, 4.8, 13.6, 0.5, 'Leguminosas'],
  ['Brócolis cozido', 25, 2.1, 4.4, 0.5, 'Vegetais'],
]
for (const [nome, calorias, proteinas, carboidratos, gorduras, categoria] of alimentos) {
  tolerate(await u.post('/api/alimentos', { nome, calorias, proteinas, carboidratos, gorduras, categoria, unidade: 'g', peso_unidade: 100 }), `alimento ${nome}`)
}
const suplementosExistentes = new Set((must(await u.get('/api/suplementos'), [200], 'suplementos') ?? []).map((x) => x.nome))
for (const [nome, dosagem, unidade, categoria, horario] of [
  ['Vitamina D3', '2000', 'UI', 'Vitamina', 'manha'],
  ['Ômega 3', '1000', 'mg', 'Ácido graxo', 'almoco'],
  ['Magnésio', '300', 'mg', 'Mineral', 'noite'],
]) {
  if (suplementosExistentes.has(nome)) continue
  tolerate(await u.post('/api/suplementos', { nome, dosagem, unidade, categoria, horario }), `suplemento ${nome}`)
}
const templatesExistentes = must(await u.get('/api/workout-templates'), [200], 'templates') ?? []
const tpl = templatesExistentes.find((t) => t.letra === 'A') ?? must(await u.post('/api/workout-templates', {
  letra: 'A', nome: 'Treino A — Pernas e glúteos', descricao: 'Foco em membros inferiores', modalidade: 'musculacao', duracao_estimada: 60,
  exercicios: [
    { nome: 'Agachamento livre', series: 4, repeticoes: 10, peso_padrao: 30, unidade_peso: 'cada_lado' },
    { nome: 'Leg press 45°', series: 4, repeticoes: 12, peso_padrao: 60, unidade_peso: 'cada_lado' },
    { nome: 'Cadeira extensora', series: 3, repeticoes: 15, peso_padrao: 35, unidade_peso: 'total' },
  ],
}), [200, 201], 'template A')
if (!templatesExistentes.some((t) => t.letra === 'B')) {
  await u.post('/api/workout-templates', { letra: 'B', nome: 'Corrida leve', descricao: 'Rodagem de 30 min', modalidade: 'corrida', duracao_estimada: 30 })
}

const dia = (offset) => {
  const d = new Date()
  d.setDate(d.getDate() - offset)
  return d.toISOString().slice(0, 10)
}
for (let i = 21; i >= 0; i--) {
  const date = dia(i)
  const peso = +(70.4 - (21 - i) * 0.1 + (i % 3) * 0.15).toFixed(1)
  const consumidas = 1750 + (i % 5) * 60
  const gastas = 2200 + (i % 4) * 90
  const treino = i % 2 === 0
  must(await u.put(`/api/daily-logs/${date}`, {
    peso, calorias_consumidas: consumidas, calorias_gastas: gastas, deficit: gastas - consumidas,
    proteina: 118 + (i % 4) * 4, carbo: 190 + (i % 5) * 8, gordura: 52 + (i % 3) * 3, treino, exercicio: treino ? 'Musculação' : '', observacoes: '',
  }), [200], `registro ${date}`)
  must(await u.put(`/api/daily-nutrition/${date}`, {
    total_calorias: consumidas, total_proteina: 118, total_carbo: 190, total_gordura: 52,
    refeicoes: [
      { nome: 'Café da manhã', itens: [
        { nome: 'Aveia em flocos', quantidade: 40, calorias: 158, proteina: 5.6, carbo: 26.6, gordura: 3.4 },
        { nome: 'Banana prata', quantidade: 100, calorias: 98, proteina: 1.3, carbo: 26, gordura: 0.1 },
      ] },
      { nome: 'Almoço', itens: [
        { nome: 'Arroz integral cozido', quantidade: 150, calorias: 186, proteina: 3.9, carbo: 38.7, gordura: 1.5 },
        { nome: 'Peito de frango grelhado', quantidade: 150, calorias: 239, proteina: 48, carbo: 0, gordura: 4.8 },
      ] },
    ],
  }), [200], `nutrição ${date}`)
  if (treino) {
    must(await u.put(`/api/daily-workouts/${date}`, {
      total_calorias: 380, total_duracao: 55,
      treinos: [{
        template_id: tpl?.id ?? null, template_letra: 'A', template_nome: 'Treino A — Pernas e glúteos', modalidade: 'musculacao',
        duracao: 55, intensidade: 'normal', calorias_gastas: 380,
        exercicios: [
          { nome: 'Agachamento livre', series_realizadas: 4, series_planejadas: 4, repeticoes_realizadas: 10, repeticoes_planejadas: 10, peso_usado: 30 + (21 - i) * 0.5, concluido: true },
          { nome: 'Leg press 45°', series_realizadas: 4, series_planejadas: 4, repeticoes_realizadas: 12, repeticoes_planejadas: 12, peso_usado: 60, concluido: true },
        ],
      }],
    }), [200], `treino ${date}`)
  }
}
writeFileSync('demo-credenciais.json', JSON.stringify({ base, usuaria: { email: DEMO.email, senha: DEMO.senha }, master: { email: MASTER_EMAIL } }, null, 2))
console.log('Dados de demonstração criados. Usuária fictícia:', DEMO.email, '(credenciais em demo-credenciais.json, ignorado pelo Git)')
