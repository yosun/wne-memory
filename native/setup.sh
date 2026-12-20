#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
umask 077
mkdir -p .local/native/platform .local/native/kit
app=63ff547ce8072d02bc400e9a1f4b5c82662c7ae8
kit=54eea7a7f59661e3fb2f3aa94479c18c3909fba9
git -C ../app archive "$app" server src engine docs tools validate.mjs public/guide.json public/schema.json public/example.json package.json | tar xf - -C .local/native/platform
git -C ../kit archive "$kit" MESH.md MATERIALS.md STYLE.md README.md CHARACTERS.md POOLS.md | tar xf - -C .local/native/kit
test -e .local/native/platform/node_modules || ln -s ../../node_modules .local/native/platform/node_modules
