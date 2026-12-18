#!/bin/sh
set -e

HTML="${HTML_DIR:-/usr/share/nginx/html}/index.html"
CONF_DIR="${NGINX_CONF_DIR:-/etc/nginx/conf.d}"

# One image for prd + stg; telemetry is on only when OTEL_ENABLED=true.
: "${OTEL_ENABLED:=false}"
export OTEL_ENABLED
export VITE_ORIGIN_ENDPOINT NODE_ENV
envsubst '${VITE_ORIGIN_ENDPOINT} ${NODE_ENV} ${OTEL_ENABLED}' \
	< "$HTML" > "$HTML.tmp"
mv "$HTML.tmp" "$HTML"

# Gateway host from OTEL_GATEWAY_HOST, else from the OTLP endpoint URL.
# Fallback keeps nginx booting in stg where no telemetry is proxied.
if [ -z "${OTEL_GATEWAY_HOST:-}" ] && [ -n "${OTEL_EXPORTER_OTLP_TRACES_ENDPOINT:-}" ]; then
	OTEL_GATEWAY_HOST=$(printf '%s' "$OTEL_EXPORTER_OTLP_TRACES_ENDPOINT" |
		sed -E 's#^[a-zA-Z]+://([^/]+).*$#\1#')
fi
: "${OTEL_GATEWAY_HOST:=otlp-gateway.invalid}"
export OTEL_GATEWAY_HOST

# Doppler stores `Authorization=Basic <b64>`; strip the name so nginx does not
# double the prefix.
OTEL_AUTH_HEADER=${OTEL_AUTH_HEADER:-}
OTEL_AUTH_HEADER=${OTEL_AUTH_HEADER#Authorization=}
OTEL_AUTH_HEADER=${OTEL_AUTH_HEADER#Authorization: }
OTEL_AUTH_HEADER=${OTEL_AUTH_HEADER#Authorization:}
export OTEL_AUTH_HEADER

# Explicit variable list: nginx's own $vars must survive untouched.
envsubst '${OTEL_GATEWAY_HOST} ${OTEL_AUTH_HEADER}' \
	< "$CONF_DIR/default.conf.template" > "$CONF_DIR/default.conf"
