set -eu
mkdir -p .local
pin=1964f14e3b5c31d507c10fd88c7d1abd2b09d6d0
git -C ../app archive "$pin" server src engine validate.mjs public/example.json package.json | tar xf - -C .local
test -e .local/node_modules || ln -s ../../app/node_modules .local/node_modules
