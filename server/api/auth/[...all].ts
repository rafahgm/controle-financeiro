import { serverAuth } from '#server/modules/auth/instance'
import { ProblemError } from '#server/utils/errors'
import { sendProblem } from '#server/utils/problem'
import { enforceRateLimit, ruleForAuthPath } from '#server/utils/rate-limit'

/**
 * Superfície própria do Better Auth (`docs/API.md` §1). Os endpoints são
 * gerados pela biblioteca e deliberadamente não duplicados no OpenAPI; aqui só
 * aplicamos o limite de requisições, que precisa do evento H3 para resolver o
 * endereço de origem.
 */
export default defineEventHandler(async (event) => {
  try {
    enforceRateLimit(event, ruleForAuthPath(event.path))
  }
  catch (error) {
    if (error instanceof ProblemError) {
      return sendProblem(event, {
        status: error.status,
        code: error.code,
        title: error.title,
        detail: error.detail,
      })
    }

    throw error
  }

  return serverAuth().handler(toWebRequest(event))
})
