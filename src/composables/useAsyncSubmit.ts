import { ref } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';

interface UseAsyncSubmitOptions {
  blockNavigation?: boolean;
  onStart?: () => void;
  onFinish?: () => void;
}

export function useAsyncSubmit(
  options: UseAsyncSubmitOptions = { blockNavigation: true },
) {
  const isSubmitting = ref(false);
  let navigationBlocked = false;
  let deferredNavigation: (() => void) | null = null;

  const execute = async <T>(
    handler: () => Promise<T>,
  ): Promise<T | undefined> => {
    if (isSubmitting.value) {
      return;
    }
    isSubmitting.value = true;
    options.onStart?.();

    if (options.blockNavigation) {
      navigationBlocked = true;
    }

    try {
      return await handler();
    } catch (error) {
      console.error(error);
    } finally {
      isSubmitting.value = false;
      options.onFinish?.();
      navigationBlocked = false;
      deferredNavigation?.();
      deferredNavigation = null;
    }
  };

  if (options.blockNavigation) {
    onBeforeRouteLeave(() => {
      if (!navigationBlocked) {
        return true;
      }

      return new Promise<boolean>((resolve) => {
        deferredNavigation = () => resolve(true);
      });
    });
  }

  return { isSubmitting, execute };
}
