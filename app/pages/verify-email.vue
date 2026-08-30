<template>
  <div class="space-y-6">
    <div class="space-y-1">
      <h1 class="text-lg text-highlighted font-semibold">
        Confirme seu e-mail
      </h1>

      <p class="text-sm text-muted">
        Enviamos um link de confirmação para
        <strong v-if="email">{{ email }}</strong>

        <span v-else>o endereço informado</span>.
        Abra o link para liberar o acesso aos seus dados.
      </p>
    </div>

    <UAlert
      v-if="feedback"
      :color="feedback.color"
      variant="subtle"
      :icon="feedback.icon"
      :title="feedback.title"
    />

    <div class="space-y-3">
      <UButton
        block
        color="neutral"
        variant="subtle"
        icon="i-lucide-mail"
        :label="resendLabel"
        :disabled="cooldown > 0 || !email"
        :loading="pending"
        @click="onResend"
      />

      <p class="text-center text-sm text-muted">
        Não recebeu? Verifique a caixa de spam antes de reenviar.
      </p>
    </div>

    <div class="flex justify-between text-sm">
      <ULink to="/login">
        Voltar ao login
      </ULink>

      <UButton
        variant="link"
        color="neutral"
        label="Sair"
        @click="onSignOut"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useHead({ title: 'Confirme seu e-mail' })

const COOLDOWN_SECONDS = 60

const route = useRoute()
const { user, clear } = useAuthSession()

const pending = ref(false)
const cooldown = ref(0)
const feedback = ref<{ color: 'success' | 'error', icon: string, title: string } | undefined>()

const email = computed(() => {
  const fromQuery = route.query.email

  return user.value?.email ?? (typeof fromQuery === 'string' ? fromQuery : '')
})

const resendLabel = computed(() =>
  cooldown.value > 0 ? `Reenviar em ${cooldown.value}s` : 'Reenviar confirmação',
)

let timer: ReturnType<typeof setInterval> | undefined

function startCooldown(): void {
  cooldown.value = COOLDOWN_SECONDS

  timer = setInterval(() => {
    cooldown.value -= 1

    if (cooldown.value <= 0 && timer) {
      clearInterval(timer)
      timer = undefined
    }
  }, 1000)
}

onBeforeUnmount(() => {
  if (timer) {
    clearInterval(timer)
  }
})

async function onResend(): Promise<void> {
  if (!email.value) {
    return
  }

  pending.value = true

  const { error } = await authClient.sendVerificationEmail({
    email: email.value,
    callbackURL: '/dashboard',
  })

  pending.value = false

  feedback.value = error
    ? { color: 'error', icon: 'i-lucide-triangle-alert', title: 'Não foi possível reenviar agora. Tente novamente em alguns instantes.' }
    : { color: 'success', icon: 'i-lucide-mail-check', title: 'Se o endereço estiver pendente de confirmação, o link foi reenviado.' }

  startCooldown()
}

async function onSignOut(): Promise<void> {
  await authClient.signOut()
  clear()
  await navigateTo('/login')
}
</script>
