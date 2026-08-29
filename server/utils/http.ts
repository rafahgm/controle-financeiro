const UUID_SEGMENT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const NUMERIC_SEGMENT = /^\d+$/
const OPAQUE_SEGMENT = /^[\w-]{20,}$/

/**
 * Normaliza um caminho para uso como label de log/métrica. Remove query string
 * e substitui identificadores por marcadores, evitando cardinalidade alta e
 * qualquer valor pertencente a um titular.
 */
export function toRouteTemplate(path: string): string {
  const [withoutHash = ''] = path.split('#')
  const [withoutQuery = ''] = withoutHash.split('?')

  if (withoutQuery === '' || withoutQuery === '/') {
    return '/'
  }

  const segments = withoutQuery.split('/').map((segment) => {
    if (segment === '') {
      return segment
    }

    if (UUID_SEGMENT.test(segment) || NUMERIC_SEGMENT.test(segment) || OPAQUE_SEGMENT.test(segment)) {
      return ':id'
    }

    return segment
  })

  return segments.join('/')
}
