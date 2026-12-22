#!/usr/bin/env node
// Starts Pletl Pack: the backend (Spring Boot, port 8080) and the frontend (Vite, port 5173)
// together. Press Ctrl+C to stop both.  Usage:  npm start
import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const backendDir = path.join(root, 'backend')
const frontendDir = path.join(root, 'frontend')
const isWindows = process.platform === 'win32'
let stopping = false
const FRONTEND_PORT = 5173
const BACKEND_PORT = 8080

const pink = (s) => `\x1b[38;5;199m${s}\x1b[0m`
const bold = (s) => `\x1b[1m${s}\x1b[0m`
const grey = (s) => `\x1b[90m${s}\x1b[0m`

function fail(message) {
  console.error(`\n${bold('Pletl Pack could not start.')}\n${message}\n`)
  process.exit(1)
}

// 1. Requirements -----------------------------------------------------------
const java = spawnSync('java', ['-version'], { encoding: 'utf8', shell: isWindows })
if (java.error || java.status !== 0) {
  fail('Java was not found. Install Java 21 or newer (see README.md, "What you need"), then open a new terminal and try again.')
}
const javaVersion = Number((/version "(\d+)/.exec(`${java.stderr}${java.stdout}`) ?? [])[1])
if (javaVersion && javaVersion < 17) {
  fail(`Java ${javaVersion} is too old. Install Java 21 or newer (see README.md).`)
}

function portFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer()
    server.once('error', () => resolve(false))
    server.once('listening', () => server.close(() => resolve(true)))
    server.listen(port, '0.0.0.0')
  })
}
for (const port of [FRONTEND_PORT, BACKEND_PORT]) {
  if (!(await portFree(port))) {
    fail(
      `Port ${port} is already in use. Pletl Pack is probably already running in another window:\n` +
        `open http://localhost:${FRONTEND_PORT}, or close the other window (Ctrl+C) and try again.`,
    )
  }
}

// 2. First run: install the frontend packages ---------------------------------
if (!existsSync(path.join(frontendDir, 'node_modules'))) {
  console.log(pink('First start: installing the frontend packages (this happens once)…'))
  const install = spawnSync('npm', ['install'], { cwd: frontendDir, stdio: 'inherit', shell: isWindows })
  if (install.status !== 0) fail('Installing the frontend packages failed. Check your internet connection and try again.')
}

// 3. Start both ---------------------------------------------------------------
const children = []

function run(name, command, args, cwd, colour) {
  const child = spawn(command, args, { cwd, shell: isWindows && command.endsWith('.cmd"'), env: process.env })
  const prefix = `\x1b[${colour}m${name.padEnd(8)}\x1b[0m│ `
  const pipe = (stream, out) => {
    let buffer = ''
    stream.on('data', (chunk) => {
      buffer += chunk.toString()
      const lines = buffer.split(/\r?\n/)
      buffer = lines.pop() ?? ''
      for (const line of lines) if (line.trim()) out.write(prefix + line + '\n')
    })
  }
  pipe(child.stdout, process.stdout)
  pipe(child.stderr, process.stderr)
  child.on('exit', (code) => {
    if (!stopping) {
      console.error(`\n${bold(`The ${name} stopped unexpectedly (code ${code}).`)} Stopping everything. Scroll up to see why.\n`)
      stop(code || 1)
    }
  })
  children.push(child)
  return child
}

console.log(`\n${pink(bold('Pletl Pack'))} is starting… ${grey('(the first start can take a few minutes)')}\n`)

run(
  'backend',
  // Full path: some Windows setups do not look in the current folder for commands.
  isWindows ? `"${path.join(backendDir, 'mvnw.cmd')}"` : path.join(backendDir, 'mvnw'),
  ['-q', 'spring-boot:run', '-Dspring-boot.run.profiles=dev'],
  backendDir,
  '90',
)
run('frontend', process.execPath, [path.join(frontendDir, 'node_modules', 'vite', 'bin', 'vite.js')], frontendDir, '35')

// 4. Tell the user where to open it ------------------------------------------
function lanAddresses() {
  const found = []
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const address of list ?? []) {
      if (address.family !== 'IPv4' || address.internal) continue
      if (/vEthernet|VirtualBox|VMware|WSL|Hyper-V|docker|br-|veth/i.test(name)) continue
      found.push({ name, ip: address.address })
    }
  }
  // Wi-Fi first: that is what phones use.
  return found.sort((a, b) => Number(/wi-?fi|wlan|wireless/i.test(b.name)) - Number(/wi-?fi|wlan|wireless/i.test(a.name)))
}

async function waitForBackend() {
  const started = Date.now()
  while (Date.now() - started < 10 * 60 * 1000) {
    if (stopping) return
    try {
      const response = await fetch(`http://127.0.0.1:${BACKEND_PORT}/api/samples`)
      if (response.ok) {
        const lines = [
          '',
          pink('━'.repeat(58)),
          `  ${bold('Pletl Pack is ready.')}`,
          '',
          `  On this computer:  ${bold(`http://localhost:${FRONTEND_PORT}`)}`,
          ...lanAddresses().map(({ name, ip }, i) =>
            `  ${i === 0 ? 'On your phone:   ' : '                 '}  ${bold(`http://${ip}:${FRONTEND_PORT}`)}  ${grey(`(${name})`)}`,
          ),
          '',
          `  ${grey('Phone and computer must be on the same Wi-Fi.')}`,
          `  ${grey('To stop Pletl Pack, press Ctrl+C in this window.')}`,
          pink('━'.repeat(58)),
          '',
        ]
        console.log(lines.join('\n'))
        return
      }
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 1000))
  }
}
waitForBackend()

// 5. Stopping -----------------------------------------------------------------
function stop(code = 0) {
  if (stopping) return
  stopping = true
  console.log(grey('\nStopping Pletl Pack…'))
  for (const child of children) {
    if (child.exitCode !== null) continue
    if (isWindows) {
      spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
    } else {
      child.kill('SIGTERM')
    }
  }
  setTimeout(() => process.exit(code), 500)
}
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
process.on('SIGHUP', () => stop(0))
