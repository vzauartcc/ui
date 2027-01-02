import type { Attributes } from '@opentelemetry/api';
import type {
  ReadableSpan,
  SpanExporter,
  TimedEvent,
} from '@opentelemetry/sdk-trace-web';

const REDACTED = 'REDACTED';

const REDACTED_QUERY_PARAMS = new Set([
  'access_token',
  'api_key',
  'apikey',
  'awsaccesskeyid',
  'client_secret',
  'code',
  'id_token',
  'key',
  'password',
  'refresh_token',
  'session',
  'sessionid',
  'sig',
  'signature',
  'state',
  'token',
  'x-amz-credential',
  'x-amz-security-token',
  'x-amz-signature',
  'x-goog-credential',
  'x-goog-signature',
]);

const URL_ATTRIBUTES = new Set([
  'http.url',
  'url.full',
  'url.original',
  'url.query',
]);

const QUERY_ATTRIBUTE = 'url.query';

function redactQueryString(query: string): string {
  let url: URL;
  try {
    url = new URL(`http://redacted.invalid/?${query}`);
  } catch {
    return query;
  }

  let changed = false;
  for (const name of new Set(url.searchParams.keys())) {
    if (REDACTED_QUERY_PARAMS.has(name.toLowerCase())) {
      url.searchParams.set(name, REDACTED);
      changed = true;
    }
  }

  return changed ? url.search.slice(1) : query;
}

function redactUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value, window.location.origin);
  } catch {
    return value;
  }

  if (url.search.length <= 1) {
    return value;
  }

  let changed = false;
  for (const name of new Set(url.searchParams.keys())) {
    if (REDACTED_QUERY_PARAMS.has(name.toLowerCase())) {
      url.searchParams.set(name, REDACTED);
      changed = true;
    }
  }

  return changed ? url.href : value;
}

function redactAttributes(attributes: Attributes): Attributes {
  let changed = false;
  const next: Attributes = {};

  for (const [key, value] of Object.entries(attributes)) {
    if (typeof value === 'string' && URL_ATTRIBUTES.has(key)) {
      const redacted =
        key === QUERY_ATTRIBUTE ? redactQueryString(value) : redactUrl(value);
      if (redacted !== value) {
        changed = true;
      }
      next[key] = redacted;
      continue;
    }

    next[key] = value;
  }

  return changed ? next : attributes;
}

function redactEvents(events: Array<TimedEvent>): Array<TimedEvent> {
  let changed = false;
  const next = events.map((event) => {
    if (!event.attributes) {
      return event;
    }

    const attributes = redactAttributes(event.attributes);

    if (attributes === event.attributes) {
      return event;
    }

    changed = true;
    return { ...event, attributes };
  });

  return changed ? next : events;
}

function redactSpan(span: ReadableSpan): ReadableSpan {
  const attributes = redactAttributes(span.attributes);
  const events = redactEvents(span.events);

  if (attributes === span.attributes && events === span.events) {
    return span;
  }

  const clone: ReadableSpan = {
    name: span.name,
    kind: span.kind,
    spanContext: () => span.spanContext(),
    startTime: span.startTime,
    endTime: span.endTime,
    status: span.status,
    attributes,
    links: span.links,
    events,
    duration: span.duration,
    ended: span.ended,
    resource: span.resource,
    instrumentationScope: span.instrumentationScope,
    droppedAttributesCount: span.droppedAttributesCount,
    droppedEventsCount: span.droppedEventsCount,
    droppedLinksCount: span.droppedLinksCount,
    ...(span.parentSpanContext && {
      parentSpanContext: span.parentSpanContext,
    }),
  };

  return clone;
}

export class RedactingSpanExporter implements SpanExporter {
  readonly #inner: SpanExporter;

  constructor(inner: SpanExporter) {
    this.#inner = inner;
  }

  export(
    spans: Array<ReadableSpan>,
    resultCallback: Parameters<SpanExporter['export']>[1],
  ): void {
    this.#inner.export(spans.map(redactSpan), resultCallback);
  }

  shutdown(): Promise<void> {
    return this.#inner.shutdown();
  }

  forceFlush(): Promise<void> {
    return this.#inner.forceFlush?.() ?? Promise.resolve();
  }
}
