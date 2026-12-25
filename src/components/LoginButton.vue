<script setup lang="ts">
import VatsimLoginConsentDialog from '@/components/VatsimLoginConsentDialog.vue';
import Button from 'primevue/button';
import { ref } from 'vue';

const consentVisible = ref(false);

const doLogin = () => {
  consentVisible.value = true;
};
</script>

<template>
  <Button
    @click.prevent="doLogin"
    label="Log in with VATSIM"
    class="block w-fit mx-auto" />
  <VatsimLoginConsentDialog v-model:visible="consentVisible" />
</template>

<style lang="css" scoped></style>
