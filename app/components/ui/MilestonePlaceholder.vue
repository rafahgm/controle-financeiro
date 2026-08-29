<template>
  <UDashboardPanel :id="id">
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
          Esta área ainda não tem comportamento. Ela existe para validar a
          navegação, os temas claro e escuro e o layout responsivo entregues no
          M1. A funcionalidade chega no milestone {{ milestone }} do roadmap.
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
}

defineProps<Props>()
</script>
