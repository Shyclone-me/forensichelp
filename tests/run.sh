#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
node lib/parser.test.cjs
node lib/cross-parser.test.cjs
node lib/compare.test.cjs
node tests/engine.cjs
node tests/accuracy.cjs
node tests/contracts.cjs
node tests/automatic.cjs
node tests/rules.cjs
if [ "$#" -gt 0 ]; then node tests/browser.cjs "$1"; node tests/upgrade.cjs "$1"; fi
