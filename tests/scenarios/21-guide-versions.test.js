import {test} from 'node:test';
import {execFileSync} from 'node:child_process';

test('guide version unit tests cover all parsers, exit codes, and validation failures', () => {
  execFileSync('python3', ['-m', 'unittest', 'discover', '-s', 'tests/unit', '-p', 'test_guide_versions.py'], {stdio: 'pipe'});
});

test('committed guide version manifest passes validation', () => {
  execFileSync('python3', ['-I', 'scripts/check-guide-versions.py', '--validate'], {stdio: 'pipe'});
});
