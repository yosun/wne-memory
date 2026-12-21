#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
umask 077
app=3166b24d6b4c413c1d44ac69bd3e1c6e9813028e
kit=d2c1a10ee807207f4d8976012eb56617a39ee46f
root=.local/native
for dir in .local "$root" "$root/platform" "$root/kit"; do
  if [ -L "$dir" ] || { [ -e "$dir" ] && [ ! -d "$dir" ]; }; then
    echo "Expected a local directory at $dir" >&2
    exit 1
  fi
done
mkdir -p "$root"

# Always install in an empty tree. Older platforms link node_modules to the
# app checkout, and npm ci removes the existing installation before rebuilding.
stage=$(mktemp -d "$root/.setup.XXXXXX")
trap 'rm -r "$stage"' EXIT
mkdir "$stage/platform" "$stage/kit"
git -C ../app archive "$app" server src engine docs tools validate.mjs public/guide.json public/schema.json public/example.json package.json package-lock.json > "$stage/platform.tar"
tar xf "$stage/platform.tar" -C "$stage/platform"
git -C ../kit archive "$kit" MESH.md MATERIALS.md STYLE.md README.md CHARACTERS.md POOLS.md > "$stage/kit.tar"
tar xf "$stage/kit.tar" -C "$stage/kit"
(
  cd "$stage/platform"
  npm ci --ignore-scripts --no-audit --no-fund --prefer-offline --include=dev --include=optional
  node --input-type=module -e '
    import {readFileSync} from "node:fs";
    const read = file => JSON.parse(readFileSync(file, "utf8"));
    const lock = read("package-lock.json").packages;
    for (const name of Object.keys(lock[""].dependencies)) {
      const path = "node_modules/" + name;
      if (read(path + "/package.json").version !== lock[path].version) throw Error("Dependency mismatch: " + name);
    }
  '
  printf '{"app":"%s","kit":"%s"}\n' "$app" "$kit" > stack.json
)

# Preserve prior files, including local edits, outside the active runtime.
# Publish the platform (and its stack marker) only after the kit is in place.
backup=
for name in kit platform; do
  dest="$root/$name"
  if [ -d "$dest" ]; then
    if [ ! -L "$dest/node_modules" ] && diff -qr "$stage/$name" "$dest" >/dev/null; then
      continue
    fi
    if [ -z "$backup" ]; then
      backup=$(mktemp -d "$root/.previous.XXXXXX")
      echo "Preserving previous runtime files in $backup" >&2
    fi
    mv "$dest" "$backup/$name"
  fi
  mv "$stage/$name" "$dest"
done
