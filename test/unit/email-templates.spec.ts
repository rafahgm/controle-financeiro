import { describe, expect, it } from 'vitest'
import { escapeHtml, renderEmail } from '#server/services/email/templates'

describe('templates de e-mail', () => {
  it('escapa conteúdo vindo do usuário', () => {
    expect(escapeHtml('<script>alert(1)</script>')).toBe(
      '&lt;script&gt;alert(1)&lt;/script&gt;',
    )
  })

  it('não injeta HTML do nome na mensagem', () => {
    const rendered = renderEmail('verification', {
      name: '<img src=x onerror=alert(1)>',
      url: 'https://app.example.com/verificar?token=abc',
    })

    expect(rendered.html).not.toContain('<img')
    expect(rendered.html).toContain('&lt;img')
  })

  it('usa assunto e texto em pt-BR por tipo', () => {
    const verification = renderEmail('verification', { name: 'Ana', url: 'https://x.test/a' })
    const reset = renderEmail('password-reset', { name: 'Ana', url: 'https://x.test/b' })

    expect(verification.subject).toContain('Confirme')
    expect(reset.subject).toContain('Redefinição')
    expect(verification.text).toContain('https://x.test/a')
    expect(reset.text).toContain('https://x.test/b')
  })

  it('não inclui dado financeiro', () => {
    const rendered = renderEmail('password-reset', { name: 'Ana', url: 'https://x.test/b' })

    expect(rendered.text).not.toMatch(/R\$|saldo|fatura/i)
  })
})
