#!/bin/sh
# No package manager, Firebase credentials, or external build-time requests.
set -eu
cd "$(dirname "$0")/../.."
test -f index.html
test -f _redirects
test -f favicon.svg
test -f firebase-config.js
rm -rf dist
mkdir -p dist
cp ./*.html ./*.css ./*.js favicon.svg _redirects dist/
if [ -d images ]; then cp -R images dist/images; fi
node games/build.mjs
echo "Built $(find dist -type f | wc -l | tr -d ' ') static files."
