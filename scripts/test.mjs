#!/usr/bin/env node
// Runs every test: backend (JUnit) and frontend (type check, lint, Vitest).  Usage:  npm test
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const isWindows = process.platform === 'win32'
const frontend = path.join(root, 'frontend')

function step(title, command, args, cwd) {
  console.log(`\n\x1b[1m▶ ${title}\x1b[0m`)
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', shell: isWindows })
  if (result.status !== 0) {
    console.error(`\n\x1b[31m✗ ${title} failed\x1b[0m`)
    process.exit(result.status ?? 1)
  }
}

if (!existsSync(path.join(frontend, 'node_modules'))) step('Install frontend packages', 'npm', ['install'], frontend)
const backend = path.join(root, 'backend')
step('Backend tests', isWindows ? `"${path.join(backend, 'mvnw.cmd')}"` : path.join(backend, 'mvnw'), ['-q', 'test'], backend)
step('Frontend type check', 'npx', ['tsc', '-b'], frontend)
step('Frontend lint', 'npx', ['oxlint'], frontend)
step('Frontend tests', 'npx', ['vitest', 'run'], frontend)
console.log('\n\x1b[32m✓ All tests passed\x1b[0m\n')
