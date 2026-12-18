#!/bin/sh
# Standalone CI entry point. No install or network needed for the core tests.
set -eu
cd "$(dirname "$0")/.."
sh tests/run.sh
node build.cjs --check
if [ "${SHY_BROWSER:-0}" = 1 ]; then
  node tests/browser.cjs portable
  node tests/browser.cjs pages
  node tests/hosted.cjs
fi
