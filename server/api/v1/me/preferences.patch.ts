import { updatePreferencesSchema } from '~~/shared/schemas/preferences'
import { updatePreferences } from '#server/modules/auth/preferences/service'
import { requireSession } from '#server/modules/auth/session'
import { defineApiHandler } from '#server/utils/handler'
import { parseOrThrow } from '#server/utils/validation'

export default defineApiHandler(async (event) => {
  const actor = await requireSession(event)
  const command = parseOrThrow(updatePreferencesSchema, await readBody(event))

  return { data: await updatePreferences(actor, command) }
})
