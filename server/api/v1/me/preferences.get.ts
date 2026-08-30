import { getPreferences } from '#server/modules/auth/preferences/service'
import { requireSession } from '#server/modules/auth/session'
import { defineApiHandler } from '#server/utils/handler'

export default defineApiHandler(async (event) => {
  const actor = await requireSession(event)

  return { data: await getPreferences(actor) }
})
