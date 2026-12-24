#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
release_env="${QURABIC_ANDROID_RELEASE_ENV:-$HOME/.local/share/qurabic-android-upload/release.env}"
artifact_dir="${QURABIC_ANDROID_ARTIFACT_DIR:-$HOME/.local/share/qurabic-android-upload}"
requested_version_code="${QURABIC_ANDROID_VERSION_CODE:-}"
requested_version_name="${QURABIC_ANDROID_VERSION_NAME:-}"

if [[ ! -r "$release_env" ]]; then
  printf 'Missing private Android release configuration: %s\n' "$release_env" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "$release_env"
set +a
if [[ -n "$requested_version_code" ]]; then
  export QURABIC_ANDROID_VERSION_CODE="$requested_version_code"
fi
if [[ -n "$requested_version_name" ]]; then
  export QURABIC_ANDROID_VERSION_NAME="$requested_version_name"
fi
: "${QURABIC_ANDROID_VERSION_CODE:?Set QURABIC_ANDROID_VERSION_CODE in the private release config or environment.}"
: "${QURABIC_ANDROID_VERSION_NAME:?Set QURABIC_ANDROID_VERSION_NAME in the private release config or environment.}"

artifact="$artifact_dir/qurabic-$QURABIC_ANDROID_VERSION_NAME-code$QURABIC_ANDROID_VERSION_CODE.aab"
if [[ -e "$artifact" ]]; then
  printf 'Refusing to overwrite existing release artifact: %s\n' "$artifact" >&2
  exit 1
fi

if [[ -z "${ANDROID_HOME:-}" ]]; then
  for sdk in "$HOME/Android/Sdk" "$HOME/.local/share/android-sdk"; do
    if [[ -f "$sdk/platforms/android-36/android.jar" ]]; then
      export ANDROID_HOME="$sdk"
      break
    fi
  done
fi
if [[ -z "${ANDROID_HOME:-}" || ! -f "$ANDROID_HOME/platforms/android-36/android.jar" ]]; then
  printf 'Android SDK platform 36 not found. Set ANDROID_HOME to its SDK directory.\n' >&2
  exit 1
fi
export ANDROID_SDK_ROOT="$ANDROID_HOME"

bundletool="${QURABIC_BUNDLETOOL:-$artifact_dir/bundletool-all-1.18.3.jar}"
if [[ ! -f "$bundletool" ]]; then
  printf 'Missing bundletool 1.18.3: %s\n' "$bundletool" >&2
  exit 1
fi

mkdir -p "$artifact_dir"
chmod 700 "$artifact_dir"
build_log="$(mktemp)"
validation_log="$(mktemp)"
manifest_file="$(mktemp)"
sync_log="$(mktemp)"
trap 'rm -f "$build_log" "$validation_log" "$manifest_file" "$sync_log"' EXIT

if [[ ! -x "$repo_root/node_modules/.bin/cap" ]]; then
  printf 'Capacitor CLI is missing. Install the project dependencies before building the Android release.\n' >&2
  exit 1
fi
if (cd "$repo_root" && ./node_modules/.bin/cap sync android) >"$sync_log" 2>&1; then
  tail -n 8 "$sync_log"
else
  tail -n 35 "$sync_log" >&2
  exit 1
fi

if (cd "$repo_root/android" && ./gradlew :app:bundleRelease --rerun-tasks --no-daemon --max-workers=1 -Dorg.gradle.jvmargs=-Xmx1024m) >"$build_log" 2>&1; then
  tail -n 12 "$build_log"
else
  tail -n 45 "$build_log" >&2
  exit 1
fi

bundle="$repo_root/android/app/build/outputs/bundle/release/app-release.aab"
java -jar "$bundletool" dump manifest --bundle="$bundle" --module=base >"$manifest_file"
grep -F "android:versionCode=\"$QURABIC_ANDROID_VERSION_CODE\"" "$manifest_file" >/dev/null
grep -F "android:versionName=\"$QURABIC_ANDROID_VERSION_NAME\"" "$manifest_file" >/dev/null
grep -F 'package="com.qurabic.indo"' "$manifest_file" >/dev/null
bash "$repo_root/scripts/android/check-aab-permissions.sh" "$manifest_file"
jarsigner -verify "$bundle" >"$validation_log" 2>&1
java -jar "$bundletool" validate --bundle="$bundle" >>"$validation_log" 2>&1
bash "$repo_root/scripts/android/aab-offline-fallback.test.sh" "$bundle"

install -m 600 "$bundle" "$artifact"
printf 'Validated signed AAB: %s\n' "$artifact"
printf 'App: com.qurabic.indo · version %s · code %s\n' "$QURABIC_ANDROID_VERSION_NAME" "$QURABIC_ANDROID_VERSION_CODE"
sha256sum "$artifact"
