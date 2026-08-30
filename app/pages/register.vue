<template>
  <div class="space-y-6">
    <div class="space-y-1">
      <h1 class="text-lg text-highlighted font-semibold">
        Criar conta
      </h1>

      <p class="text-sm text-muted">
        Comece a organizar entradas, saídas e investimentos.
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
      :schema="signUpSchema"
      :state="state"
      class="space-y-4"
      @submit="onSubmit"
    >
      <UFormField
        label="Nome"
        name="name"
        required
      >
        <UInput
          v-model="state.name"
          autocomplete="name"
          class="w-full"
        />
      </UFormField>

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
        :description="`Ao menos ${MIN_PASSWORD_LENGTH} caracteres.`"
        required
      >
        <UInput
          v-model="state.password"
          type="password"
          autocomplete="new-password"
          class="w-full"
        />
      </UFormField>

      <UFormField
        label="Confirmar senha"
        name="passwordConfirmation"
        required
      >
        <UInput
          v-model="state.passwordConfirmation"
          type="password"
          autocomplete="new-password"
          class="w-full"
        />
      </UFormField>

      <UButton
        type="submit"
        block
        :loading="pending"
        label="Criar conta"
      />
    </UForm>

    <div class="text-center text-sm">
      <ULink to="/login">
        Já tenho conta
      </ULink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { MIN_PASSWORD_LENGTH, signUpSchema } from '~~/shared/schemas/auth'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Criar conta' })

const state = reactive({ name: '', email: '', password: '', passwordConfirmation: '' })
const pending = ref(false)
const errorMessage = ref('')

async function onSubmit(): Promise<void> {
  pending.value = true
  errorMessage.value = ''

  const { error } = await authClient.signUp.email({
    name: state.name,
    email: state.email,
    password: state.password,
  })

  pending.value = false

  if (error) {
    errorMessage.value = 'Não foi possível concluir o cadastro. Revise os dados e tente novamente.'
    return
  }

  // Sempre seguimos para a mesma tela, sem revelar se o e-mail já existia.
  await navigateTo({ path: '/verify-email', query: { email: state.email } })
}
</script>
