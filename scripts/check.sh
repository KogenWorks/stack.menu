failed=0
js_failed=0

for f in functions/*.js lib/*.js public/*.js public/design/*.js scripts/*.mjs; do
  if ! node --check "$f"; then
    printf 'FAIL js-syntax: %s\n' "$f"
    js_failed=1
  fi
done
if [ "$js_failed" -ne 0 ]; then
  printf 'FAIL js-syntax\n'
  failed=$((failed + 1))
fi

if ! python3 -m py_compile scripts/*.py; then
  printf 'FAIL py-compile\n'
  failed=$((failed + 1))
fi

if ! npm run build; then
  printf 'FAIL build\n'
  failed=$((failed + 1))
fi

if ! STACK_MENU_CHECK_AGENT=1 npm run check; then
  printf 'FAIL scenario-checks\n'
  failed=$((failed + 1))
fi

printf 'summary: %s of 4 steps failed\n' "$failed"
[ "$failed" -eq 0 ]
