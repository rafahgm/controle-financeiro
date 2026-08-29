<template>
  <UApp :locale="ptBr">
    <NuxtRouteAnnouncer />

    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>

<script setup lang="ts">
import { pt_br as ptBr } from '@nuxt/ui/locale'
</script>
