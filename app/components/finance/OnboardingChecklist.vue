<template>
  <UPageCard
    title="Primeiros passos"
    description="Quatro ações independentes para deixar o mês organizado. Você pode dispensar e reabrir depois em Configurações."
  >
    <template #footer>
      <UButton
        color="neutral"
        variant="ghost"
        label="Dispensar"
        :loading="dismissing"
        @click="emit('dismiss')"
      />
    </template>

    <ul class="grid gap-3 sm:grid-cols-2">
      <li
        v-for="step in steps"
        :key="step.to"
      >
        <UButton
          :to="step.to"
          :icon="step.icon"
          color="neutral"
          variant="subtle"
          block
          class="justify-start"
          :label="step.label"
        />
      </li>
    </ul>
  </UPageCard>
</template>

<script setup lang="ts">
interface Props {
  dismissing?: boolean
}

interface Emits {
  dismiss: []
}

defineProps<Props>()
const emit = defineEmits<Emits>()

// ONB-002: passos independentes, concluíveis em qualquer ordem.
const steps = [
  { label: 'Cadastrar primeira entrada', icon: 'i-lucide-trending-up', to: '/transactions/income' },
  { label: 'Cadastrar despesa recorrente', icon: 'i-lucide-repeat', to: '/recurrences' },
  { label: 'Cadastrar cartão', icon: 'i-lucide-credit-card', to: '/credit-cards' },
  { label: 'Cadastrar investimento', icon: 'i-lucide-piggy-bank', to: '/investments' },
]
</script>
