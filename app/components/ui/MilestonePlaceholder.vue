<template>
  <UPageCard
    v-if="embedded"
    :title="title"
    :description="description"
    icon="i-lucide-hammer"
  >
    <p class="text-sm text-muted">
      {{ pendingMessage }}
    </p>
  </UPageCard>

  <UDashboardPanel
    v-else
    :id="id"
  >
    <template #header>
      <UDashboardNavbar :title="title">
        <template #right>
          <UBadge
            variant="subtle"
            color="neutral"
          >
            {{ milestone }}
          </UBadge>
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <UPageCard
        :title="title"
        :description="description"
        icon="i-lucide-hammer"
      >
        <p class="text-sm text-muted">
          {{ pendingMessage }}
        </p>
      </UPageCard>
    </template>
  </UDashboardPanel>
</template>

<script setup lang="ts">
interface Props {
  id: string
  title: string
  description: string
  milestone: string
  /** Renderiza só o cartão, para compor dentro de uma página já existente. */
  embedded?: boolean
}

const props = defineProps<Props>()

const pendingMessage = computed(() =>
  `Esta área ainda não tem comportamento. A funcionalidade chega no milestone ${props.milestone} do roadmap.`,
)
</script>
