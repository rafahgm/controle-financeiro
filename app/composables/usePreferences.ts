import type { UpdatePreferencesCommand } from '~~/shared/schemas/preferences'
import type { PreferencesDto } from '~~/shared/types/preferences'

interface PreferencesResponse {
  data: PreferencesDto
}

/**
 * Preferências do titular. Formulários financeiros e de conta aguardam a
 * confirmação do servidor: não há atualização otimista (`AGENTS.md`).
 */
export function usePreferences() {
  const state = useNuxtData<PreferencesResponse>('preferences')

  const { data, status, error, refresh } = useFetch<PreferencesResponse>(
    '/api/v1/me/preferences',
    { key: 'preferences' },
  )

  async function update(command: UpdatePreferencesCommand): Promise<PreferencesDto> {
    const response = await $fetch<PreferencesResponse>('/api/v1/me/preferences', {
      method: 'PATCH',
      body: command,
    })

    data.value = response
    state.data.value = response

    return response.data
  }

  return {
    preferences: computed(() => data.value?.data),
    status,
    error,
    refresh,
    update,
  }
}
