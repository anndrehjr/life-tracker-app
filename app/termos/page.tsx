import Link from "next/link"
import { ScrollText } from "lucide-react"

export const metadata = { title: "Termos de Uso — Life Tracker" }

export default function TermosPage() {
  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground mb-6 inline-block">
          ← Voltar
        </Link>

        <div className="mb-8 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/20"><ScrollText className="w-5 h-5 text-emerald-500" /></div>
          <div>
            <h1 className="text-2xl font-bold">Termos de Uso</h1>
            <p className="text-sm text-muted-foreground">Última atualização: 21 de julho de 2026</p>
          </div>
        </div>

        <article className="space-y-6 text-sm leading-relaxed text-foreground [&_h2]:text-base [&_h2]:font-semibold [&_h2]:mt-2 [&_h2]:mb-2 [&_p]:text-muted-foreground [&_li]:text-muted-foreground">
          <section>
            <h2>1. O que é o Life Tracker</h2>
            <p>
              O Life Tracker é um serviço de registro pessoal de nutrição, treinos e suplementação,
              oferecido pelo controlador do serviço a clientes (&quot;contas&quot;) contratantes. Cada
              conta acessa apenas os seus próprios dados; contas diferentes nunca compartilham
              informações entre si.
            </p>
          </section>

          <section>
            <h2>2. Aviso importante: isto não é aconselhamento médico</h2>
            <p>
              O Life Tracker é uma ferramenta de registro e acompanhamento pessoal. Os cálculos de
              calorias, macronutrientes e metabolismo são estimativas baseadas nos dados informados
              pelo próprio usuário e não substituem a avaliação de um médico, nutricionista ou
              educador físico. Decisões sobre saúde, dieta ou treino devem ser tomadas com
              acompanhamento profissional qualificado.
            </p>
          </section>

          <section>
            <h2>3. Contas e acesso</h2>
            <p>
              Cada conta é administrada por um ou mais usuários com o papel &quot;administrador&quot;,
              que pode convidar outros usuários (&quot;membros&quot;) para acessar os mesmos dados.
              O administrador é responsável por quem convida e pelas permissões concedidas dentro
              da própria conta. Credenciais de acesso são pessoais e intransferíveis — o
              compartilhamento de senha é de responsabilidade de quem compartilha.
            </p>
          </section>

          <section>
            <h2>4. Uso aceitável</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Não é permitido tentar acessar dados de outra conta (tenant) sem autorização.</li>
              <li>Não é permitido usar o serviço para armazenar dados que não sejam de uso pessoal do próprio usuário ou de sua equipe convidada.</li>
              <li>Não é permitido automatizar requisições de forma a sobrecarregar o serviço (o sistema aplica limites de taxa e pode bloquear temporariamente quem exceder o uso normal).</li>
            </ul>
          </section>

          <section>
            <h2>5. Disponibilidade e responsabilidade</h2>
            <p>
              O serviço é oferecido &quot;como está&quot;, com melhor esforço de disponibilidade,
              sem garantia de funcionamento ininterrupto. Backups do banco de dados são realizados
              diariamente, mas o usuário pode a qualquer momento exportar os próprios dados em
              formato JSON (página &quot;Exportar dados&quot;) como cópia adicional.
            </p>
          </section>

          <section>
            <h2>6. Encerramento de conta</h2>
            <p>
              O usuário administrador pode solicitar o encerramento e a exclusão da própria conta a
              qualquer momento, pela página &quot;Conta&quot;. O acesso é bloqueado imediatamente; os
              dados são fisicamente apagados após um prazo de retenção de 30 dias (ver{" "}
              <Link href="/privacidade" className="underline hover:text-foreground">Política de Privacidade</Link>).
              O controlador também pode suspender ou encerrar contas em caso de uso que viole estes
              termos.
            </p>
          </section>

          <section>
            <h2>7. Alterações nestes termos</h2>
            <p>
              Estes termos podem ser atualizados para refletir mudanças no serviço. A data de
              &quot;última atualização&quot; no topo desta página indica a versão vigente.
            </p>
          </section>

          <section>
            <h2>8. Lei aplicável</h2>
            <p>Estes termos são regidos pelas leis da República Federativa do Brasil.</p>
          </section>

          <section>
            <h2>9. Contato</h2>
            <p>
              Dúvidas sobre estes termos: <a className="underline hover:text-foreground" href="mailto:anndreh01@gmail.com">anndreh01@gmail.com</a>.
            </p>
          </section>
        </article>
      </div>
    </main>
  )
}
