import { SpanStatusCode, context, trace } from '@opentelemetry/api';
import type { Attributes } from '@opentelemetry/api';
import { SeverityNumber, logs } from '@opentelemetry/api-logs';
import { ZoneContextManager } from '@opentelemetry/context-zone';
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { registerInstrumentations } from '@opentelemetry/instrumentation';
import { DocumentLoadInstrumentation } from '@opentelemetry/instrumentation-document-load';
import { FetchInstrumentation } from '@opentelemetry/instrumentation-fetch';
import {
  defaultResource,
  resourceFromAttributes,
} from '@opentelemetry/resources';
import {
  BatchLogRecordProcessor,
  LoggerProvider,
} from '@opentelemetry/sdk-logs';
import {
  BatchSpanProcessor,
  WebTracerProvider,
} from '@opentelemetry/sdk-trace-web';
import {
  ATTR_DEPLOYMENT_ENVIRONMENT_NAME,
  ATTR_EXCEPTION_MESSAGE,
  ATTR_EXCEPTION_STACKTRACE,
  ATTR_EXCEPTION_TYPE,
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_VERSION,
} from '@opentelemetry/semantic-conventions';
import { RedactingSpanExporter } from './telemetryRedaction';

const SERVICE_NAME = 'zau-ui';
const DEPLOYMENT_ENVIRONMENT = 'production';
const LEGACY_DEPLOYMENT_ENVIRONMENT = 'deployment.environment';
const TRACES_ENDPOINT = '/otlp/v1/traces';
const LOGS_ENDPOINT = '/otlp/v1/logs';

const BATCH_LIMITS = {
  maxQueueSize: 512,
  maxExportBatchSize: 256,
  scheduledDelayMillis: 5000,
  exportTimeoutMillis: 10_000,
};

interface NormalizedError {
  name: string;
  message: string;
  stacktrace?: string;
}

let enabled = false;

function parseEnabled(value: unknown): boolean {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    return ['true', '1', 'yes', 'on'].includes(value.trim().toLowerCase());
  }
  return false;
}

export function isTelemetryEnabled(): boolean {
  return enabled;
}

function normalizeError(error: unknown): NormalizedError {
  if (error instanceof Error) {
    const normalized: NormalizedError = {
      name: error.name || 'Error',
      message: error.message || String(error),
    };
    if (error.stack) {
      normalized.stacktrace = error.stack;
    }
    return normalized;
  }

  if (typeof error === 'string') {
    return { name: 'Error', message: error };
  }

  try {
    return { name: 'Error', message: JSON.stringify(error) };
  } catch {
    return { name: 'Error', message: String(error) };
  }
}

export function captureError(
  error: unknown,
  source: string,
  attributes: Attributes = {},
): void {
  if (!enabled) {
    return;
  }

  try {
    const normalized = normalizeError(error);
    const tracer = trace.getTracer(SERVICE_NAME);

    tracer.startActiveSpan(
      `error.${source}`,
      {
        attributes: {
          ...attributes,
          'error.source': source,
          [ATTR_EXCEPTION_MESSAGE]: normalized.message,
        },
      },
      (span) => {
        span.recordException(normalized);
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: normalized.message,
        });

        logs.getLogger(SERVICE_NAME).emit({
          severityNumber: SeverityNumber.ERROR,
          severityText: 'ERROR',
          body: normalized.message,
          attributes: {
            ...attributes,
            'error.source': source,
            [ATTR_EXCEPTION_TYPE]: normalized.name,
            ...(normalized.stacktrace && {
              [ATTR_EXCEPTION_STACKTRACE]: normalized.stacktrace,
            }),
          },
          context: context.active(),
        });

        span.end();
      },
    );
  } catch {
    // Telemetry must never break the app.
  }
}

export function initTelemetry(): void {
  const config = window.__OTEL_CONFIG__;
  if (!parseEnabled(config?.enabled)) {
    enabled = false;
    return;
  }

  enabled = true;

  try {
    // defaultResource() supplies telemetry.sdk.*, which Grafana needs to
    // identify the SDK; ours wins on conflicts.
    const resource = defaultResource().merge(
      resourceFromAttributes({
        [ATTR_SERVICE_NAME]: SERVICE_NAME,
        [ATTR_SERVICE_VERSION]: __APP_VERSION__,
        [ATTR_DEPLOYMENT_ENVIRONMENT_NAME]: DEPLOYMENT_ENVIRONMENT,
        // Legacy key kept alongside the semconv one; Grafana queries use it.
        [LEGACY_DEPLOYMENT_ENVIRONMENT]: DEPLOYMENT_ENVIRONMENT,
      }),
    );

    const tracerProvider = new WebTracerProvider({
      resource,
      spanProcessors: [
        new BatchSpanProcessor(
          new RedactingSpanExporter(
            new OTLPTraceExporter({
              url: config?.tracesEndpoint || TRACES_ENDPOINT,
            }),
          ),
          BATCH_LIMITS,
        ),
      ],
    });

    tracerProvider.register({ contextManager: new ZoneContextManager() });

    const loggerProvider = new LoggerProvider({
      resource,
      processors: [
        new BatchLogRecordProcessor({
          exporter: new OTLPLogExporter({
            url: config?.logsEndpoint || LOGS_ENDPOINT,
          }),
          ...BATCH_LIMITS,
        }),
      ],
    });

    logs.setGlobalLoggerProvider(loggerProvider);

    registerInstrumentations({
      tracerProvider,
      loggerProvider,
      instrumentations: [
        new FetchInstrumentation({
          propagateTraceHeaderCorsUrls: [/\/api\//, /\/devapi\//],
          // Avoid tracing the exporter's own requests.
          ignoreUrls: [/\/otlp\/v1\/(traces|logs)/],
        }),
        new DocumentLoadInstrumentation(),
      ],
    });
  } catch (error) {
    enabled = false;
    console.error('Failed to initialize telemetry', error);
  }
}
