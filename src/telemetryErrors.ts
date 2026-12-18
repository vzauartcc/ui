import { captureError, isTelemetryEnabled } from '@/telemetry';
import type { App } from 'vue';
import type { Router } from 'vue-router';

export function installTelemetryErrorHandlers(app: App, router: Router): void {
  if (!isTelemetryEnabled()) {
    return;
  }

  app.config.errorHandler = (err, _instance, info) => {
    captureError(err, 'vue', { 'vue.error.info': info });
    console.error(err);
  };

  window.addEventListener('error', (event) => {
    captureError(event.error ?? event.message, 'window', {
      'error.filename': event.filename,
      'error.lineno': event.lineno,
      'error.colno': event.colno,
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    captureError(event.reason, 'unhandledrejection');
  });

  router.onError((error, to) => {
    captureError(error, 'router', { 'vue.router.route': to.fullPath });
  });
}
