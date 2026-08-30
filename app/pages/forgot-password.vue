<template>
  <div class="space-y-6">
    <div class="space-y-1">
      <h1 class="text-lg text-highlighted font-semibold">
        Recuperar senha
      </h1>

      <p class="text-sm text-muted">
        Informe seu e-mail e enviaremos um link para definir uma nova senha.
      </p>
    </div>

    <UAlert
      v-if="sent"
      color="success"
      variant="subtle"
      icon="i-lucide-mail-check"
      title="Se existir uma conta com esse endereço, o link de recuperação foi enviado."
    />

    <UForm
      v-else
      :schema="requestPasswordResetSchema"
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

      <UButton
        type="submit"
        block
        :loading="pending"
        label="Enviar link"
      />
    </UForm>

    <div class="text-center text-sm">
      <ULink to="/login">
        Voltar ao login
      </ULink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { requestPasswordResetSchema } from '~~/shared/schemas/auth'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Recuperar senha' })

const state = reactive({ email: '' })
const pending = ref(false)
const sent = ref(false)

async function onSubmit(): Promise<void> {
  pending.value = true

  await authClient.requestPasswordReset({
    email: state.email,
    redirectTo: '/reset-password',
  })

  pending.value = false
  // Resposta idêntica com ou sem conta: não permite enumerar endereços.
  sent.value = true
}
</script>
