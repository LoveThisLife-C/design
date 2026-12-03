#!/usr/bin/env bash
# Rebuild the bundled CSS/JS from their parts (no npm needed).
cd "$(dirname "$0")"
cat css/parts/*.css > css/styles.css
cat js/parts/*.js > js/main.js
echo "built css/styles.css and js/main.js"
