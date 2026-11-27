import Link from "next/link"
import { ShieldCheck } from "lucide-react"

export const metadata = { title: "Política de Privacidade — Life Tracker" }

export default function PrivacidadePage() {
  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground mb-6 inline-block">
          ← Voltar
        </Link>

        <div className="mb-8 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/20"><ShieldCheck className="w-5 h-5 text-emerald-500" /></div>
          <div>
            <h1 className="text-2xl font-bold">Política de Privacidade</h1>
            <p className="text-sm text-muted-foreground">Última atualização: 21 de julho de 2026 · conforme a LGPD (Lei 13.709/2018)</p>
          </div>
        </div>

        <article className="space-y-6 text-sm leading-relaxed text-foreground [&_h2]:text-base [&_h2]:font-semibold [&_h2]:mt-2 [&_h2]:mb-2 [&_p]:text-muted-foreground [&_li]:text-muted-foreground [&_td]:text-muted-foreground [&_th]:text-foreground">
          <section>
            <h2>1. Controlador dos dados</h2>
            <p>
              O controlador dos dados tratados pelo Life Tracker é André Aguiar, contato{" "}
              <a className="underline hover:text-foreground" href="mailto:anndreh01@gmail.com">anndreh01@gmail.com</a>,
              que responde por qualquer solicitação relacionada a esta política.
            </p>
          </section>

          <section>
            <h2>2. Quais dados são coletados</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-2 pr-3">Dado</th>
                    <th className="py-2">Para quê</th>
                  </tr>
                </thead>
                <tbody className="align-top">
                  <tr className="border-b border-border/50">
                    <td className="py-2 pr-3">Nome e email</td>
                    <td className="py-2">Identificação da conta, login, comunicação sobre a conta</td>
                  </tr>
                  <tr className="border-b border-border/50">
                    <td className="py-2 pr-3">Senha</td>
                    <td className="py-2">Nunca é armazenada em texto puro — apenas um hash criptográfico (bcrypt) é guardado</td>
                  </tr>
                  <tr className="border-b border-border/50">
                    <td className="py-2 pr-3">Registros de nutrição, treino e suplementação</td>
                    <td className="py-2">O conteúdo principal do serviço, inserido voluntariamente pelo próprio usuário</td>
                  </tr>
                  <tr className="border-b border-border/50">
                    <td className="py-2 pr-3">Endereço IP e user-agent</td>
                    <td className="py-2">Segurança da sessão, prevenção de abuso e detecção de acessos suspeitos</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-3">Logs de auditoria (ações realizadas, data/hora)</td>
                    <td className="py-2">Segurança, investigação de incidentes e cumprimento de obrigação legal</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2>3. Base legal do tratamento</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Execução de contrato</strong> (art. 7º, V) — para os dados necessários a prestar o serviço contratado.</li>
              <li><strong>Legítimo interesse</strong> (art. 7º, IX) — para logs de segurança, prevenção de fraude e limitação de taxa.</li>
              <li><strong>Cumprimento de obrigação legal</strong> (art. 7º, II) — para retenção mínima de registros de auditoria.</li>
            </ul>
          </section>

          <section>
            <h2>4. Com quem os dados são compartilhados</h2>
            <p>
              Os dados não são vendidos nem compartilhados com terceiros para fins de marketing. O
              serviço roda em infraestrutura própria (servidor dedicado); não há uso de serviços de
              analytics ou rastreamento de terceiros nas páginas da aplicação.
            </p>
          </section>

          <section>
            <h2>5. Isolamento entre contas</h2>
            <p>
              Cada conta (tenant) tem seus dados isolados por duas camadas independentes: filtro na
              aplicação e Row-Level Security no banco de dados (o banco recusa fisicamente qualquer
              consulta sem o identificador da conta correta). Um usuário de uma conta nunca acessa
              dados de outra.
            </p>
          </section>

          <section>
            <h2>6. Cookies</h2>
            <p>
              É usado apenas um cookie essencial (<code className="text-xs bg-muted/50 px-1 py-0.5 rounded">lt_session</code>),
              necessário para manter a sessão autenticada. Ele é <code className="text-xs bg-muted/50 px-1 py-0.5 rounded">HttpOnly</code>,
              não é acessível por JavaScript e não é usado para rastreamento ou publicidade. Não há
              cookies de terceiros.
            </p>
          </section>

          <section>
            <h2>7. Retenção e exclusão</h2>
            <p>
              Os dados da conta são mantidos enquanto ela estiver ativa. Ao solicitar a exclusão da
              conta (página &quot;Conta&quot;), o acesso é bloqueado imediatamente e os dados são
              apagados fisicamente do banco em até 30 dias — prazo que permite reverter uma exclusão
              feita por engano e cumprir eventual obrigação legal de guarda mínima. Logs de
              auditoria podem ser mantidos por período adicional, anonimizados (sem vínculo com a
              conta ou usuário excluído), com base no legítimo interesse em segurança.
            </p>
          </section>

          <section>
            <h2>8. Seus direitos como titular</h2>
            <p>Nos termos do art. 18 da LGPD, você pode solicitar a qualquer momento:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Acesso e portabilidade</strong> — exporte todos os seus dados a qualquer momento na página &quot;Exportar dados&quot;.</li>
              <li><strong>Correção</strong> — edite diretamente qualquer registro incorreto dentro do próprio sistema.</li>
              <li><strong>Eliminação</strong> — solicite a exclusão da conta na página &quot;Conta&quot;.</li>
              <li><strong>Informação sobre compartilhamento</strong> e <strong>revogação de consentimento</strong> — entre em contato pelo email abaixo.</li>
            </ul>
          </section>

          <section>
            <h2>9. Segurança</h2>
            <p>
              Senhas com hash bcrypt, sessões com expiração e revogação, proteção contra CSRF,
              limite de tentativas de login, conexão sempre via HTTPS, cabeçalhos de segurança
              (HSTS, X-Frame-Options) e isolamento de dados por Row-Level Security no banco.
            </p>
          </section>

          <section>
            <h2>10. Contato / encarregado</h2>
            <p>
              Para exercer qualquer direito ou tirar dúvidas sobre esta política:{" "}
              <a className="underline hover:text-foreground" href="mailto:anndreh01@gmail.com">anndreh01@gmail.com</a>.
            </p>
          </section>
        </article>
      </div>
    </main>
  )
}
