<template>
  <UDashboardPanel id="dashboard">
    <template #header>
      <UDashboardNavbar title="Dashboard" />
    </template>

    <template #body>
      <div class="space-y-6">
        <FinanceOnboardingChecklist
          v-if="showChecklist"
          :dismissing="dismissing"
          @dismiss="onDismiss"
        />

        <UiMilestonePlaceholder
          id="dashboard-content"
          title="Resumo do mês"
          description="KPIs de previsto e realizado, gráficos de fluxo e itens de atenção."
          milestone="M7"
          embedded
        />
      </div>
    </template>
  </UDashboardPanel>
</template>

<script setup lang="ts">
useHead({ title: 'Dashboard' })

const toast = useToast()
const { preferences, update } = usePreferences()

const dismissing = ref(false)

const showChecklist = computed(() => preferences.value?.onboardingCompleted === false)

async function onDismiss(): Promise<void> {
  dismissing.value = true

  try {
    await update({ onboardingCompleted: true })
  }
  catch {
    toast.add({ title: 'Não foi possível dispensar agora. Tente novamente.', color: 'error' })
  }
  finally {
    dismissing.value = false
  }
}
</script>
