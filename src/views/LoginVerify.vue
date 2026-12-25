<script setup lang="ts">
import { userService } from '@/services/user/user.service';
import { useUserStore } from '@/stores/user';
import { useTitle } from '@/utils/title';
import { toastError } from '@/utils/toast';
import { HTTPError } from 'ky';
import Card from 'primevue/card';
import ProgressSpinner from 'primevue/progressspinner';
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

useTitle('Processing Login. . .');

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const loading = ref(true);

onMounted(async () => {
  const code = route.query.code;
  const state = route.query.state;

  if (!code || Array.isArray(code)) {
    console.error('invalid or missing auth code');

    toastError('Error logging in!', 'Invalid or missing auth code.');
    router.push('/');

    return;
  }

  if (!state || Array.isArray(state)) {
    console.error('invalid or missing oauth state');

    toastError(
      'Error logging in!',
      'Your login session expired. Please try logging in again.',
    );
    router.push('/');

    return;
  }

  try {
    await userService.processLogin(code, state);

    await userStore.getUser(true);

    const redirectTo = localStorage.getItem('redirect') || '/';

    localStorage.removeItem('redirect');

    router.push(redirectTo);
  } catch (error) {
    let errorMessage = 'Something went wrong, please try again later.';

    if (error instanceof HTTPError) {
      const data = error.data;
      if (
        typeof data === 'object' &&
        data !== null &&
        'message' in data &&
        typeof data.message === 'string'
      ) {
        errorMessage = data.message;
      } else {
        // Non-JSON error body (e.g., nginx 502/504 HTML page)
        errorMessage = `Server error (${error.response.status}). Please try again later.`;
      }

      if (
        error.response.status === 400 &&
        errorMessage.includes('[Authorize Data]')
      ) {
        toastError(
          'Authorization Failure!',
          'Unable to process login, please authorize all requested VATSIM data.',
        );
      } else if (
        error.response.status === 400 &&
        errorMessage.toLowerCase().includes('login session')
      ) {
        toastError(
          'Login Session Expired!',
          'Your login session expired. Please try logging in again.',
        );
        router.push('/');
      } else {
        toastError('Error Logging In!', errorMessage);
      }
    } else {
      console.error('error logging in', error);
      toastError('Error Logging In!', errorMessage);
    }
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <Card>
    <template #title>Processing login, please wait. . . .</template>
    <template #content>
      <ProgressSpinner v-if="loading" />
      <p v-else>
        An error has occurred logging you in. Please try again later.
      </p>
    </template>
  </Card>
</template>

<style lang="css" scoped></style>
