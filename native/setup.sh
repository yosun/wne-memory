#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
umask 077
mkdir -p .local/native/platform .local/native/kit
app=3166b24d6b4c413c1d44ac69bd3e1c6e9813028e
kit=d2c1a10ee807207f4d8976012eb56617a39ee46f
git -C ../app archive "$app" server src engine docs tools validate.mjs public/guide.json public/schema.json public/example.json package.json | tar xf - -C .local/native/platform
git -C ../kit archive "$kit" MESH.md MATERIALS.md STYLE.md README.md CHARACTERS.md POOLS.md | tar xf - -C .local/native/kit
test -e .local/native/platform/node_modules || ln -s ../../node_modules .local/native/platform/node_modules
