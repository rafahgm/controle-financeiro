<template>
  <div class="space-y-6">
    <div class="space-y-1">
      <h1 class="text-lg text-highlighted font-semibold">
        Definir nova senha
      </h1>

      <p class="text-sm text-muted">
        Escolha uma senha nova. As sessões abertas serão encerradas.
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
      v-if="token"
      :schema="resetPasswordSchema"
      :state="state"
      class="space-y-4"
      @submit="onSubmit"
    >
      <UFormField
        label="Nova senha"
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
        label="Salvar nova senha"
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
import { MIN_PASSWORD_LENGTH, resetPasswordSchema } from '~~/shared/schemas/auth'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Definir nova senha' })

const route = useRoute()
const toast = useToast()

const state = reactive({ password: '', passwordConfirmation: '' })
const pending = ref(false)
const errorMessage = ref('')

const token = computed(() => (typeof route.query.token === 'string' ? route.query.token : ''))

onMounted(() => {
  if (!token.value) {
    errorMessage.value = 'O link é inválido ou expirou. Peça um novo e-mail de recuperação.'
  }
})

async function onSubmit(): Promise<void> {
  pending.value = true
  errorMessage.value = ''

  const { error } = await authClient.resetPassword({
    newPassword: state.password,
    token: token.value,
  })

  pending.value = false

  if (error) {
    errorMessage.value = 'Não foi possível redefinir a senha. O link pode ter expirado ou já ter sido usado.'
    return
  }

  toast.add({ title: 'Senha atualizada. Entre com a nova senha.', color: 'success' })
  await navigateTo('/login')
}
</script>
