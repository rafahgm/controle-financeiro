<template>
  <div class="space-y-6">
    <div class="space-y-1">
      <h1 class="text-lg text-highlighted font-semibold">
        Entrar
      </h1>

      <p class="text-sm text-muted">
        Acesse sua conta para acompanhar suas finanças.
      </p>
    </div>

    <UAlert
      v-if="errorMessage"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :title="errorMessage"
    />

    <UForm
      :schema="signInSchema"
      :state="state"
      class="space-y-4"
      @submit="onSubmit"
    >
      <UFormField
        label="E-mail"
        name="email"
        required
      >
        <UInput
          v-model="state.email"
          type="email"
          autocomplete="email"
          class="w-full"
        />
      </UFormField>

      <UFormField
        label="Senha"
        name="password"
        required
      >
        <UInput
          v-model="state.password"
          type="password"
          autocomplete="current-password"
          class="w-full"
        />
      </UFormField>

      <UButton
        type="submit"
        block
        :loading="pending"
        label="Entrar"
      />
    </UForm>

    <USeparator label="ou" />

    <UButton
      block
      color="neutral"
      variant="subtle"
      icon="i-lucide-log-in"
      label="Continuar com Google"
      :loading="googlePending"
      @click="onGoogle"
    />

    <div class="flex justify-between text-sm">
      <ULink to="/forgot-password">
        Esqueci minha senha
      </ULink>

      <ULink to="/register">
        Criar conta
      </ULink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { signInSchema } from '~~/shared/schemas/auth'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Entrar' })

const route = useRoute()
const { refresh } = useAuthSession()

const state = reactive({ email: '', password: '' })
const pending = ref(false)
const googlePending = ref(false)
const errorMessage = ref('')

/** Só aceita destino same-origin, evitando redirecionamento aberto. */
const redirectTo = computed(() => {
  const target = route.query.redirect

  return typeof target === 'string' && target.startsWith('/') && !target.startsWith('//')
    ? target
    : '/dashboard'
})

async function onSubmit(): Promise<void> {
  pending.value = true
  errorMessage.value = ''

  const { error } = await authClient.signIn.email({
    email: state.email,
    password: state.password,
  })

  pending.value = false

  if (error) {
    // Mensagem neutra: não confirma se o e-mail existe.
    errorMessage.value = 'Não foi possível entrar. Verifique seus dados e se o e-mail já foi confirmado.'
    return
  }

  await refresh()
  await navigateTo(redirectTo.value)
}

async function onGoogle(): Promise<void> {
  googlePending.value = true
  errorMessage.value = ''

  const { error } = await authClient.signIn.social({
    provider: 'google',
    callbackURL: redirectTo.value,
  })

  if (error) {
    googlePending.value = false
    errorMessage.value = 'Não foi possível iniciar o login com Google.'
  }
}
</script>
