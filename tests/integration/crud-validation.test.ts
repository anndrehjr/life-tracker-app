import { describe, it, expect, beforeAll } from 'vitest'
import { TestClient } from './client'
import { getSharedTestTenant } from './setup'

describe('CRUD e validação (Zod) nas rotas de domínio', () => {
  let client: TestClient

  beforeAll(async () => {
    client = await getSharedTestTenant()
  })

  describe('Alimentos', () => {
    it('rejeita nome vazio com 400 (validação Zod, não 500)', async () => {
      const res = await client.post('/api/alimentos', { nome: '' })
      expect(res.status).toBe(400)
    })

    it('rejeita calorias absurdas com 400', async () => {
      const res = await client.post('/api/alimentos', { nome: 'X', calorias: 99999999 })
      expect(res.status).toBe(400)
    })

    it('cria, edita e exclui um alimento próprio do tenant (ciclo completo)', async () => {
      const createRes = await client.post('/api/alimentos', {
        nome: 'TESTE-CRUD-ALIMENTO', calorias: 100, proteinas: 5, carboidratos: 10, gorduras: 2,
      })
      expect(createRes.status).toBe(201)
      const created = await createRes.json()
      expect(created.global).toBe(false)

      const updateRes = await client.put(`/api/alimentos/${created.id}`, {
        nome: 'TESTE-CRUD-ALIMENTO-EDITADO', calorias: 150, proteinas: 6, carboidratos: 12, gorduras: 3,
      })
      expect(updateRes.status).toBe(200)
      const updated = await updateRes.json()
      expect(updated.nome).toBe('TESTE-CRUD-ALIMENTO-EDITADO')

      const deleteRes = await client.delete(`/api/alimentos/${created.id}`)
      expect(deleteRes.status).toBe(200)
    })
  })

  describe('Suplementos', () => {
    it('cria, edita e exclui (soft delete) um suplemento', async () => {
      const createRes = await client.post('/api/suplementos', { nome: 'TESTE-CRUD-SUPLEMENTO', dosagem: '1', unidade: 'cápsula' })
      expect(createRes.status).toBe(201)
      const created = await createRes.json()

      const updateRes = await client.put(`/api/suplementos/${created.id}`, { nome: 'TESTE-CRUD-SUPLEMENTO-2', dosagem: '2', unidade: 'cápsula' })
      expect(updateRes.status).toBe(200)

      const deleteRes = await client.delete(`/api/suplementos/${created.id}`)
      expect(deleteRes.status).toBe(200)

      // Soft delete: não aparece mais na listagem (ativo=false), mas a
      // exclusão em si retornou sucesso mesmo sem apagar a linha.
      const listRes = await client.get('/api/suplementos')
      const list: Array<{ id: string }> = await listRes.json()
      expect(list.some((s) => s.id === created.id)).toBe(false)
    })
  })

  describe('Registro diário (PUT/PATCH/DELETE)', () => {
    const testDate = '2099-01-01' // data futura, isolada de dados reais

    it('PUT cria o registro do zero', async () => {
      const res = await client.put(`/api/daily-logs/${testDate}`, {
        peso: 70, calorias_consumidas: 2000, calorias_gastas: 2200,
      })
      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.calorias_consumidas).toBe(2000)
    })

    it('PATCH atualiza só o campo enviado, sem resetar os outros', async () => {
      const res = await client.patch(`/api/daily-logs/${testDate}`, { peso: 71 })
      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.peso).toBe(71)
      expect(data.calorias_consumidas).toBe(2000) // preservado do PUT anterior
    })

    it('PATCH com corpo vazio é rejeitado (400, sem campos válidos)', async () => {
      const res = await client.patch(`/api/daily-logs/${testDate}`, {})
      expect(res.status).toBe(400)
    })

    it('DELETE remove o registro de teste (limpeza)', async () => {
      const res = await client.delete(`/api/daily-logs/${testDate}`)
      expect(res.status).toBe(200)
    })

    it('DELETE de uma data que não existe retorna 404, não um 200 falso', async () => {
      const res = await client.delete(`/api/daily-logs/${testDate}`)
      expect(res.status).toBe(404)
    })
  })

  describe('Histórico agrupado corretamente por dia (regressão do BUG-05)', () => {
    it('daily-nutrition: um PUT gera exatamente 1 entrada no histórico para aquele dia', async () => {
      const testDate = '2099-02-01'
      await client.put(`/api/daily-nutrition/${testDate}`, {
        total_calorias: 500, total_proteina: 30, total_carbo: 50, total_gordura: 10,
        refeicoes: [{ nome: 'Café', itens: [{ nome: 'Pão', quantidade: 50, calorias: 150 }] }],
      })
      const res = await client.get('/api/daily-nutrition')
      const data: Array<{ data: string }> = await res.json()
      const doDia = data.filter((d) => String(d.data).startsWith(testDate))
      expect(doDia.length).toBe(1)
    })
  })
})
