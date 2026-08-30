<template>
  <UDashboardPanel id="settings-profile">
    <template #header>
      <UDashboardNavbar title="Perfil" />
    </template>

    <template #body>
      <div class="max-w-2xl space-y-6">
        <UPageCard
          title="Conta"
          description="Dados usados para identificar você e enviar mensagens da aplicação."
        >
          <dl class="grid gap-4 sm:grid-cols-2">
            <div>
              <dt class="text-sm text-muted">
                Nome
              </dt>

              <dd class="text-highlighted">
                {{ user?.name || '—' }}
              </dd>
            </div>

            <div>
              <dt class="text-sm text-muted">
                E-mail
              </dt>

              <dd class="text-highlighted">
                {{ user?.email || '—' }}
              </dd>
            </div>

            <div>
              <dt class="text-sm text-muted">
                Situação do e-mail
              </dt>

              <dd>
                <UBadge
                  :color="user?.emailVerified ? 'success' : 'warning'"
                  variant="subtle"
                  :label="user?.emailVerified ? 'Confirmado' : 'Pendente'"
                />
              </dd>
            </div>
          </dl>
        </UPageCard>

        <UPageCard
          title="Preferências"
          description="Fuso horário e horizonte de previsão. Idioma e moeda são fixos no MVP."
        >
          <UAlert
            v-if="error"
            color="error"
            variant="subtle"
            icon="i-lucide-triangle-alert"
            title="Não foi possível carregar suas preferências."
            :description="`Tente novamente. Código: ${requestId}`"
          />

          <div
            v-else-if="status === 'pending'"
            class="space-y-3"
          >
            <USkeleton class="h-9 w-full" />

            <USkeleton class="h-9 w-full" />
          </div>

          <UForm
            v-else
            :state="form"
            class="space-y-4"
            @submit="onSubmit"
          >
            <UFormField
              label="Fuso horário"
              name="timezone"
            >
              <USelectMenu
                v-model="form.timezone"
                :items="timezones"
                class="w-full"
              />
            </UFormField>

            <UFormField
              label="Meses de previsão"
              name="forecastMonths"
              description="Entre 1 e 24 meses."
            >
              <UInputNumber
                v-model="form.forecastMonths"
                :min="1"
                :max="24"
                class="w-full"
              />
            </UFormField>

            <UFormField
              label="Tema"
              name="theme"
            >
              <UColorModeSelect class="w-full" />
            </UFormField>

            <UButton
              type="submit"
              :loading="saving"
              label="Salvar preferências"
            />
          </UForm>
        </UPageCard>
      </div>
    </template>
  </UDashboardPanel>
</template>

<script setup lang="ts">
import { DEFAULT_TIMEZONE } from '~~/shared/utils/timezone'

useHead({ title: 'Perfil' })

const toast = useToast()
const { user } = useAuthSession()
const { preferences, status, error, update } = usePreferences()

const saving = ref(false)
const form = reactive({ timezone: DEFAULT_TIMEZONE, forecastMonths: 12 })

const timezones = Intl.supportedValuesOf('timeZone')

const requestId = computed(() => {
  const data = error.value?.data as { requestId?: string } | undefined

  return data?.requestId ?? 'indisponível'
})

watchEffect(() => {
  if (preferences.value) {
    form.timezone = preferences.value.timezone
    form.forecastMonths = preferences.value.forecastMonths
  }
})

async function onSubmit(): Promise<void> {
  saving.value = true

  try {
    await update({ timezone: form.timezone, forecastMonths: form.forecastMonths })
    toast.add({ title: 'Preferências salvas.', color: 'success' })
  }
  catch {
    toast.add({ title: 'Não foi possível salvar. Tente novamente.', color: 'error' })
  }
  finally {
    saving.value = false
  }
}
</script>
