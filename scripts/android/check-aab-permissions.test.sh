#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
checker="$repo_root/scripts/android/check-aab-permissions.sh"
tmp_dir="$(mktemp -d)"
manifest="$tmp_dir/manifest.xml"
trap 'unlink "$manifest"; rmdir "$tmp_dir"' EXIT

cat > "$manifest" <<'XML'
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <uses-permission android:name="android.permission.INTERNET" />
  <receiver android:permission="android.permission.DUMP" />
</manifest>
XML
output="$(bash "$checker" "$manifest")"
[[ "$output" == 'Manifest has no shared-storage permissions.' ]]

for permission in \
  READ_EXTERNAL_STORAGE \
  WRITE_EXTERNAL_STORAGE \
  MANAGE_EXTERNAL_STORAGE \
  READ_MEDIA_AUDIO \
  READ_MEDIA_IMAGES \
  READ_MEDIA_VIDEO; do
  cat > "$manifest" <<XML
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <uses-permission android:name="android.permission.$permission" />
</manifest>
XML
  if output="$(bash "$checker" "$manifest" 2>&1)"; then
    printf 'Expected the release guard to reject %s.\n' "$permission" >&2
    exit 1
  fi
  [[ "$output" == *"Shared-storage permission is not allowed: android.permission.$permission"* ]]
done

echo 'Android release permission guard distinguishes app-private storage from shared-storage access.'
