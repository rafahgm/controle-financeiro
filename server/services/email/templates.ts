import type { EmailKind } from './types'

/**
 * Templates em pt-BR. Conteúdo vindo do usuário é escapado; o link aponta
 * sempre para a origem canônica e nenhuma mensagem inclui valor, categoria ou
 * qualquer dado financeiro.
 */

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  '\'': '&#39;',
}

export function escapeHtml(value: string): string {
  return value.replaceAll(/[&<>"']/g, character => HTML_ESCAPES[character] ?? character)
}

export interface RenderedEmail {
  subject: string
  text: string
  html: string
}

interface TemplateInput {
  name: string
  url: string
}

export function renderEmail(kind: EmailKind, input: TemplateInput): RenderedEmail {
  const name = escapeHtml(input.name.trim() || 'Olá')
  const url = escapeHtml(input.url)

  if (kind === 'verification') {
    return {
      subject: 'Confirme seu e-mail no Controle Financeiro',
      text: [
        `Olá, ${input.name.trim()}.`,
        '',
        'Confirme seu endereço de e-mail para liberar o acesso à sua conta:',
        input.url,
        '',
        'O link expira e só pode ser usado uma vez. Se você não criou esta conta, ignore esta mensagem.',
      ].join('\n'),
      html: [
        `<p>Olá, ${name}.</p>`,
        '<p>Confirme seu endereço de e-mail para liberar o acesso à sua conta:</p>',
        `<p><a href="${url}">Confirmar e-mail</a></p>`,
        '<p>O link expira e só pode ser usado uma vez. Se você não criou esta conta, ignore esta mensagem.</p>',
      ].join('\n'),
    }
  }

  return {
    subject: 'Redefinição de senha no Controle Financeiro',
    text: [
      `Olá, ${input.name.trim()}.`,
      '',
      'Recebemos um pedido para redefinir sua senha:',
      input.url,
      '',
      'O link expira e só pode ser usado uma vez. Se você não fez este pedido, ignore esta mensagem.',
    ].join('\n'),
    html: [
      `<p>Olá, ${name}.</p>`,
      '<p>Recebemos um pedido para redefinir sua senha:</p>',
      `<p><a href="${url}">Redefinir senha</a></p>`,
      '<p>O link expira e só pode ser usado uma vez. Se você não fez este pedido, ignore esta mensagem.</p>',
    ].join('\n'),
  }
}
