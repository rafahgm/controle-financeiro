import { randomBytes } from 'node:crypto'
import { serverEnv } from '#server/utils/env'

/**
 * Cabeçalhos de proteção web (`docs/SECURITY.md` §7).
 *
 * A CSP usa nonce por requisição e só é aplicada em produção: o servidor de
 * desenvolvimento depende de `eval` e WebSocket do HMR, e afrouxar a política
 * para acomodá-los enfraqueceria exatamente o ambiente que precisa dela. A
 * revisão final da CSP faz parte do M8.
 */

declare module 'h3' {
  interface H3EventContext {
    cspNonce?: string
  }
}

const STATIC_HEADERS: Record<string, string> = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()',
}

function contentSecurityPolicy(nonce: string): string {
  return [
    'default-src \'self\'',
    `script-src 'self' 'nonce-${nonce}'`,
    `style-src 'self' 'nonce-${nonce}'`,
    'img-src \'self\' data:',
    'font-src \'self\'',
    'connect-src \'self\'',
    'frame-ancestors \'none\'',
    'base-uri \'self\'',
    'form-action \'self\'',
    'object-src \'none\'',
  ].join('; ')
}

/** Insere o nonce em cada tag inline gerada pelo SSR. */
function addNonce(fragments: string[], nonce: string): string[] {
  return fragments.map(fragment =>
    fragment.replaceAll(/<(script|style)(?=[\s>])/g, `<$1 nonce="${nonce}"`),
  )
}

export default defineNitroPlugin((nitroApp) => {
  const env = serverEnv()
  const isProduction = env.NODE_ENV === 'production'

  nitroApp.hooks.hook('request', (event) => {
    for (const [name, value] of Object.entries(STATIC_HEADERS)) {
      setResponseHeader(event, name, value)
    }

    if (!isProduction) {
      return
    }

    const nonce = randomBytes(16).toString('base64')
    event.context.cspNonce = nonce
    setResponseHeader(event, 'content-security-policy', contentSecurityPolicy(nonce))
    setResponseHeader(event, 'strict-transport-security', 'max-age=31536000; includeSubDomains')
  })

  nitroApp.hooks.hook('render:html', (html, { event }) => {
    const nonce = event.context.cspNonce

    if (nonce === undefined) {
      return
    }

    html.head = addNonce(html.head, nonce)
    html.bodyPrepend = addNonce(html.bodyPrepend, nonce)
    html.bodyAppend = addNonce(html.bodyAppend, nonce)
  })
})
