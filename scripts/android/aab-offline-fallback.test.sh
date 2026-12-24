#!/usr/bin/env bash
set -euo pipefail

bundle="${1:?Pass the signed AAB path to inspect.}"
entry='base/assets/public/offline.html'

if ! unzip -Z1 "$bundle" | grep -Fx "$entry" >/dev/null; then
  printf 'Release AAB is missing the local Capacitor error page: %s\n' "$entry" >&2
  exit 1
fi

echo 'Release AAB contains the local Capacitor error page.'
