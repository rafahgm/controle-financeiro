<template>
  <div class="min-h-dvh flex flex-col items-center justify-center gap-6 bg-muted p-4">
    <div class="flex items-center gap-2 text-highlighted font-semibold">
      <UIcon
        name="i-lucide-wallet"
        class="size-6"
      />

      <span>Controle Financeiro</span>
    </div>

    <UCard class="w-full max-w-md">
      <slot />
    </UCard>

    <UColorModeButton />
  </div>
</template>

<script setup lang="ts">
</script>
