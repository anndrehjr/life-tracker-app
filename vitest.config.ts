import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    testTimeout: 15000,
    // Testes de integração compartilham sessões já autenticadas via cache
    // em setup.ts (ver comentário lá). Por padrão o Vitest isola o registro
    // de módulos por arquivo de teste — mesmo sem paralelismo, cada arquivo
    // reimportaria setup.ts do zero e o cache nunca se compartilharia entre
    // arquivos. `isolate: false` mantém o mesmo registro de módulos durante
    // toda a execução. A suíte é pequena, então abrir mão do isolamento
    // entre arquivos não traz risco real; o ganho é não disparar o rate
    // limit de login testando o próprio rate limit de login.
    fileParallelism: false,
    isolate: false,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
})
