#!/bin/bash
# Copies prebuilt xcframework dSYMs from Pods and generates any missing ones
# for frameworks embedded in the app bundle (fixes Xcode "Upload Symbols Failed").

set -euo pipefail

DSYM_FOLDER="${DWARF_DSYM_FOLDER_PATH:-}"
if [[ -z "${DSYM_FOLDER}" || ! -d "${DSYM_FOLDER}" ]]; then
  echo "note: DWARF_DSYM_FOLDER_PATH unavailable; skipping embedded framework dSYMs"
  exit 0
fi

case "${PLATFORM_NAME:-}" in
  iphoneos)
    ARCH_SLICE="ios-arm64"
    ;;
  iphonesimulator)
    ARCH_SLICE="ios-arm64_x86_64-simulator"
    ;;
  *)
    exit 0
    ;;
esac

if [[ -d "${PODS_ROOT:-}" ]]; then
  echo "Copying prebuilt xcframework dSYMs (${ARCH_SLICE})..."
  while IFS= read -r -d '' dsym; do
    name="$(basename "${dsym}")"
    dest="${DSYM_FOLDER}/${name}"
    if [[ ! -d "${dest}" ]]; then
      /usr/bin/ditto "${dsym}" "${dest}"
      echo "  copied ${name}"
    fi
  done < <(find "${PODS_ROOT}" -path "*/${ARCH_SLICE}/dSYMs/*.dSYM" -print0 2>/dev/null)
fi

APP_FRAMEWORKS="${TARGET_BUILD_DIR}/${WRAPPER_NAME}/Frameworks"
if [[ ! -d "${APP_FRAMEWORKS}" ]]; then
  echo "No embedded Frameworks folder at ${APP_FRAMEWORKS}"
  exit 0
fi

echo "Generating missing dSYMs from embedded frameworks..."
for framework in "${APP_FRAMEWORKS}"/*.framework; do
  [[ -d "${framework}" ]] || continue

  fw_name="$(basename "${framework}" .framework)"
  dsym_out="${DSYM_FOLDER}/${fw_name}.framework.dSYM"
  if [[ -d "${dsym_out}" ]]; then
    continue
  fi

  binary="${framework}/${fw_name}"
  if [[ ! -f "${binary}" ]]; then
    binary="${framework}/Versions/Current/${fw_name}"
  fi

  if [[ ! -f "${binary}" ]]; then
    continue
  fi

  echo "  generating ${fw_name}.framework.dSYM"
  if ! /usr/bin/dsymutil "${binary}" -o "${dsym_out}"; then
    echo "  warning: dsymutil failed for ${fw_name}"
    rm -rf "${dsym_out}"
  fi
done

echo "Embedded framework dSYM sync complete."
