import { closeDb } from '#server/db/client'

/** Libera o pool de conexões ao encerrar o processo. */
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('close', async () => {
    await closeDb()
  })
})
