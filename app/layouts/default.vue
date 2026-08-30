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
        <UDropdownMenu
          :items="userMenu"
          :content="{ align: 'start' }"
          class="w-full"
        >
          <UButton
            color="neutral"
            variant="ghost"
            block
            class="justify-start"
            icon="i-lucide-circle-user"
            :label="collapsed ? undefined : (user?.name || user?.email || 'Minha conta')"
            :square="collapsed"
            :aria-label="`Menu da conta de ${user?.name || user?.email || 'usuário'}`"
          />
        </UDropdownMenu>
      </template>
    </UDashboardSidebar>

    <slot />
  </UDashboardGroup>
</template>

<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { primaryNavigation, settingsNavigation } from '~/utils/navigation'

const colorMode = useColorMode()
const { user, clear } = useAuthSession()

async function onSignOut(): Promise<void> {
  await authClient.signOut()
  clear()
  await navigateTo('/login')
}

const userMenu = computed<DropdownMenuItem[][]>(() => [
  settingsNavigation.map(item => ({
    label: item.label,
    icon: item.icon,
    to: item.to,
  })),
  [
    {
      label: 'Tema claro',
      icon: 'i-lucide-sun',
      type: 'checkbox' as const,
      checked: colorMode.preference === 'light',
      onSelect: () => {
        colorMode.preference = 'light'
      },
    },
    {
      label: 'Tema escuro',
      icon: 'i-lucide-moon',
      type: 'checkbox' as const,
      checked: colorMode.preference === 'dark',
      onSelect: () => {
        colorMode.preference = 'dark'
      },
    },
    {
      label: 'Seguir o sistema',
      icon: 'i-lucide-monitor',
      type: 'checkbox' as const,
      checked: colorMode.preference === 'system',
      onSelect: () => {
        colorMode.preference = 'system'
      },
    },
  ],
  [
    {
      label: 'Sair',
      icon: 'i-lucide-log-out',
      onSelect: onSignOut,
    },
  ],
])
</script>
