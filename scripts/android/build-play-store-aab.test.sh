#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT
release_env="$tmp_dir/release.env"
artifact_dir="$tmp_dir/artifacts"
mkdir -m 700 "$artifact_dir"
printf 'QURABIC_ANDROID_VERSION_CODE=5\nQURABIC_ANDROID_VERSION_NAME=1.0.4\n' > "$release_env"
chmod 600 "$release_env"
artifact="$artifact_dir/qurabic-1.0.4-code5.aab"
printf 'existing signed release candidate\n' > "$artifact"
before="$(sha256sum "$artifact")"

if output="$(QURABIC_ANDROID_RELEASE_ENV="$release_env" QURABIC_ANDROID_ARTIFACT_DIR="$artifact_dir" bash "$repo_root/scripts/android/build-play-store-aab.sh" 2>&1)"; then
  echo 'Expected a build refusal when the versioned AAB already exists.' >&2
  exit 1
fi
if [[ "$output" != *'Refusing to overwrite existing release artifact'* ]]; then
  printf 'Unexpected refusal reason:\n%s\n' "$output" >&2
  exit 1
fi
after="$(sha256sum "$artifact")"
[[ "$before" == "$after" ]]

override_artifact="$artifact_dir/qurabic-1.0.9-code10.aab"
printf 'existing newer release candidate\n' > "$override_artifact"
before_override="$(sha256sum "$override_artifact")"
if output="$(QURABIC_ANDROID_RELEASE_ENV="$release_env" QURABIC_ANDROID_ARTIFACT_DIR="$artifact_dir" QURABIC_ANDROID_VERSION_CODE=10 QURABIC_ANDROID_VERSION_NAME=1.0.9 bash "$repo_root/scripts/android/build-play-store-aab.sh" 2>&1)"; then
  echo 'Expected the explicit version override to select the newer existing AAB.' >&2
  exit 1
fi
if [[ "$output" != *"Refusing to overwrite existing release artifact: $override_artifact"* ]]; then
  printf 'Version override was not applied after reading private config:\n%s\n' "$output" >&2
  exit 1
fi
after_override="$(sha256sum "$override_artifact")"
[[ "$before_override" == "$after_override" ]]
echo 'Android release script preserves existing candidates and honors explicit version overrides.'
