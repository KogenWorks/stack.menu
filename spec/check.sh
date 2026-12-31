#!/bin/sh
set -eu
node spec/ensure-build.mjs
npm exec --no -- quint run spec/quint/rewrite_planner.qnt --backend=typescript --invariant='confirmedScopeIsComplete and assessmentHasNoTarget and redesignUsesTargetMode' --seed=1 --max-samples=500 --max-steps=20
exec node --test --test-reporter=spec spec/spec.test.mjs
