<template>
  <UDashboardPanel id="settings-security">
    <template #header>
      <UDashboardNavbar title="Segurança" />
    </template>

    <template #body>
      <div class="max-w-2xl space-y-6">
        <UPageCard
          title="Senha"
          description="Trocar a senha encerra as outras sessões abertas."
        >
          <UAlert
            v-if="passwordError"
            class="mb-4"
            color="error"
            variant="subtle"
            icon="i-lucide-triangle-alert"
            :title="passwordError"
          />

          <UForm
            :schema="changePasswordSchema"
            :state="passwordForm"
            class="space-y-4"
            @submit="onChangePassword"
          >
            <UFormField
              label="Senha atual"
              name="currentPassword"
              required
            >
              <UInput
                v-model="passwordForm.currentPassword"
                type="password"
                autocomplete="current-password"
                class="w-full"
              />
            </UFormField>

            <UFormField
              label="Nova senha"
              name="password"
              :description="`Ao menos ${MIN_PASSWORD_LENGTH} caracteres.`"
              required
            >
              <UInput
                v-model="passwordForm.password"
                type="password"
                autocomplete="new-password"
                class="w-full"
              />
            </UFormField>

            <UFormField
              label="Confirmar nova senha"
              name="passwordConfirmation"
              required
            >
              <UInput
                v-model="passwordForm.passwordConfirmation"
                type="password"
                autocomplete="new-password"
                class="w-full"
              />
            </UFormField>

            <UButton
              type="submit"
              :loading="changingPassword"
              label="Alterar senha"
            />
          </UForm>
        </UPageCard>

        <UPageCard
          title="Sessões"
          description="Encerre o acesso em outros navegadores e dispositivos."
        >
          <div class="flex flex-wrap gap-3">
            <UButton
              color="neutral"
              variant="subtle"
              icon="i-lucide-log-out"
              label="Sair desta sessão"
              :loading="signingOut"
              @click="onSignOut"
            />

            <UButton
              color="warning"
              variant="subtle"
              icon="i-lucide-shield-x"
              label="Sair de todas as sessões"
              :loading="revoking"
              @click="onRevokeAll"
            />
          </div>
        </UPageCard>

        <UPageCard
          title="Excluir conta"
          description="A exclusão remove seus dados do banco ativo e é irreversível."
        >
          <UAlert
            class="mb-4"
            color="warning"
            variant="subtle"
            icon="i-lucide-info"
            title="Backups criptografados podem manter uma cópia até o fim do prazo de retenção."
            description="Depois desse prazo, a cópia expira automaticamente. Sessões abertas são encerradas antes da remoção."
          />

          <UAlert
            v-if="deleteError"
            class="mb-4"
            color="error"
            variant="subtle"
            icon="i-lucide-triangle-alert"
            :title="deleteError"
          />

          <UForm
            :state="deleteForm"
            class="space-y-4"
            @submit="onDelete"
          >
            <UFormField
              label="Senha atual"
              name="password"
              description="Confirmamos sua identidade antes de excluir."
              required
            >
              <UInput
                v-model="deleteForm.password"
                type="password"
                autocomplete="current-password"
                class="w-full"
              />
            </UFormField>

            <UFormField
              :label="`Digite ${CONFIRMATION_PHRASE} para confirmar`"
              name="confirmation"
              required
            >
              <UInput
                v-model="deleteForm.confirmation"
                class="w-full"
              />
            </UFormField>

            <UButton
              type="submit"
              color="error"
              :disabled="!canDelete"
              :loading="deleting"
              label="Excluir minha conta"
            />
          </UForm>
        </UPageCard>
      </div>
    </template>
  </UDashboardPanel>
</template>

<script setup lang="ts">
import { changePasswordSchema, MIN_PASSWORD_LENGTH } from '~~/shared/schemas/auth'

useHead({ title: 'Segurança' })

const CONFIRMATION_PHRASE = 'EXCLUIR'

const toast = useToast()
const { clear } = useAuthSession()

const passwordForm = reactive({ currentPassword: '', password: '', passwordConfirmation: '' })
const deleteForm = reactive({ password: '', confirmation: '' })

const changingPassword = ref(false)
const signingOut = ref(false)
const revoking = ref(false)
const deleting = ref(false)
const passwordError = ref('')
const deleteError = ref('')

const canDelete = computed(
  () => deleteForm.confirmation === CONFIRMATION_PHRASE && deleteForm.password.length > 0,
)

async function onChangePassword(): Promise<void> {
  changingPassword.value = true
  passwordError.value = ''

  const { error } = await authClient.changePassword({
    currentPassword: passwordForm.currentPassword,
    newPassword: passwordForm.password,
    revokeOtherSessions: true,
  })

  changingPassword.value = false

  if (error) {
    passwordError.value = 'Não foi possível alterar a senha. Confira a senha atual.'
    return
  }

  passwordForm.currentPassword = ''
  passwordForm.password = ''
  passwordForm.passwordConfirmation = ''
  toast.add({ title: 'Senha alterada. As outras sessões foram encerradas.', color: 'success' })
}

async function onSignOut(): Promise<void> {
  signingOut.value = true
  await authClient.signOut()
  clear()
  await navigateTo('/login')
}

async function onRevokeAll(): Promise<void> {
  revoking.value = true
  await authClient.revokeSessions()
  await authClient.signOut()
  clear()
  await navigateTo('/login')
}

async function onDelete(): Promise<void> {
  if (!canDelete.value) {
    return
  }

  deleting.value = true
  deleteError.value = ''

  const { error } = await authClient.deleteUser({ password: deleteForm.password })

  deleting.value = false

  if (error) {
    deleteError.value = 'Não foi possível excluir a conta. Confira sua senha e tente novamente.'
    return
  }

  clear()
  toast.add({ title: 'Conta excluída.', color: 'success' })
  await navigateTo('/login')
}
</script>
