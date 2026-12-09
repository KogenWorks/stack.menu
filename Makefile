.PHONY: check

check:
	for f in functions/*.js lib/*.js public/*.js public/design/*.js scripts/*.mjs; do node --check "$$f" || exit 1; done
	python3 -m py_compile scripts/*.py
	npm run build
	STACK_MENU_CHECK_AGENT=1 npm run check
