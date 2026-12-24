#!/usr/bin/env bash
set -euo pipefail

manifest_file="${1:?Pass the bundletool-dumped Android manifest.}"
if [[ ! -r "$manifest_file" ]]; then
  printf 'Cannot read Android manifest: %s\n' "$manifest_file" >&2
  exit 1
fi

shared_storage_permissions=(
  READ_EXTERNAL_STORAGE
  WRITE_EXTERNAL_STORAGE
  MANAGE_EXTERNAL_STORAGE
  READ_MEDIA_AUDIO
  READ_MEDIA_IMAGES
  READ_MEDIA_VIDEO
)

for permission in "${shared_storage_permissions[@]}"; do
  qualified="android.permission.$permission"
  if grep -Eq "<uses-permission(-sdk-[^[:space:]>]+)?[[:space:]>][^>]*android:name=\"$qualified\"" "$manifest_file"; then
    printf 'Shared-storage permission is not allowed: %s\n' "$qualified" >&2
    exit 1
  fi
done

echo 'Manifest has no shared-storage permissions.'
