<template>
  <UDashboardGroup>
    <UDashboardSidebar
      collapsible
      resizable
      :ui="{ footer: 'border-t border-default' }"
    >
      <template #header="{ collapsed }">
        <NuxtLink
          to="/dashboard"
          class="flex items-center gap-2 font-semibold text-highlighted"
        >
          <UIcon
            name="i-lucide-wallet"
            class="size-5 shrink-0"
          />

          <span v-if="!collapsed">Controle Financeiro</span>
        </NuxtLink>
      </template>

      <template #default="{ collapsed }">
        <UNavigationMenu
          orientation="vertical"
          :collapsed="collapsed"
          :items="primaryNavigation"
          aria-label="Navegação principal"
        />
      </template>

      <template #footer="{ collapsed }">
        <UNavigationMenu
          orientation="vertical"
          :collapsed="collapsed"
          :items="settingsNavigation"
          aria-label="Configurações"
          class="w-full"
        />

        <UColorModeButton />
      </template>
    </UDashboardSidebar>

    <slot />
  </UDashboardGroup>
</template>

<script setup lang="ts">
import { primaryNavigation, settingsNavigation } from '~/utils/navigation'
</script>
