<script setup lang="ts">
import { useAuth } from '@/composables/useAuth';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import { useRoute } from 'vue-router';

const visible = defineModel<boolean>('visible', { required: true });

const route = useRoute();
const { loginWithVatsim } = useAuth();

const cancel = () => {
  visible.value = false;
};

const proceed = () => {
  visible.value = false;
  loginWithVatsim(route.path);
};
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    dismissableMask
    class="w-full md:w-1/2"
    header="VATSIM Login">
    <p class="leading-relaxed">
      By proceeding with login, you acknowledge that you have read and agree to
      the Virtual Chicago ARTCC
      <router-link
        to="/privacy-policy"
        class="text-primary underline"
        @click="cancel"
        >Privacy Policy</router-link
      >, and you consent to the collection, use, and disclosure of your
      information as described therein. If you do not agree, you may cancel and
      continue browsing as a guest.
    </p>
    <template #footer>
      <Button label="Cancel" outlined @click="cancel" />
      <Button label="Login with VATSIM" @click="proceed" />
    </template>
  </Dialog>
</template>

<style lang="css" scoped></style>
