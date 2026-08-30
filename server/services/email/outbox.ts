import type { EmailKind } from './types'

/**
 * Inbox de desenvolvimento e harness de teste. Mantém as mensagens somente em
 * memória do processo: nada é escrito em disco nem enviado para a internet.
 */

export interface OutboxMessage {
  kind: EmailKind
  to: string
  url: string
  sentAt: Date
}

const MAX_MESSAGES = 50

const messages: OutboxMessage[] = []

export function recordEmail(message: OutboxMessage): void {
  messages.push(message)

  if (messages.length > MAX_MESSAGES) {
    messages.splice(0, messages.length - MAX_MESSAGES)
  }
}

export function outboxMessages(): readonly OutboxMessage[] {
  return [...messages]
}

/** Última mensagem de um tipo para um destinatário, usada pelos testes. */
export function lastEmailFor(to: string, kind?: EmailKind): OutboxMessage | undefined {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index]

    if (message && message.to === to && (kind === undefined || message.kind === kind)) {
      return message
    }
  }

  return undefined
}

export function clearOutbox(): void {
  messages.length = 0
}
