import nodemailer from 'nodemailer'

let transporter: ReturnType<typeof nodemailer.createTransport> | null | undefined

// Sem SMTP_USER/SMTP_PASS configurados (dev local, testes), cai de volta pro
// comportamento anterior: só loga no console — nunca quebra o fluxo por
// causa de email.
function getTransporter() {
  if (transporter !== undefined) return transporter
  const { SMTP_USER, SMTP_PASS } = process.env
  if (!SMTP_USER || !SMTP_PASS) {
    transporter = null
    return transporter
  }
  transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  })
  return transporter
}

export async function sendEmail(params: { to: string; subject: string; html: string; text: string }): Promise<void> {
  const t = getTransporter()
  if (!t) {
    console.log(`[email] SMTP não configurado — email para ${params.to} não enviado. Assunto: "${params.subject}". Conteúdo: ${params.text}`)
    return
  }
  const from = process.env.SMTP_FROM || process.env.SMTP_USER
  try {
    await t.sendMail({ from: `Life Tracker <${from}>`, to: params.to, subject: params.subject, html: params.html, text: params.text })
  } catch (e) {
    // Falha de envio não pode derrubar a operação principal (ex.: o token de
    // reset já foi salvo no banco e continua válido mesmo se o email falhar).
    console.error('[email] falha ao enviar:', e)
  }
}
