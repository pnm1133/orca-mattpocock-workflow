// PROTOTYPE. Runs one command without a shell and returns its stdout.
import { spawn } from 'node:child_process'

export function sh(cmd, args, { cwd, env, input = '', timeoutMs = 300_000 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, env, timeout: timeoutMs })
    let out = ''
    let err = ''
    child.stdout.on('data', (d) => (out += d))
    child.stderr.on('data', (d) => (err += d))
    child.on('error', reject)
    child.on('close', (code, signal) => {
      if (code === 0) return resolve(out)
      const why = signal ? `was stopped by ${signal}` : `exited with ${code}`
      const error = new Error(`${cmd} ${args.slice(0, 2).join(' ')} ${why}\n${(out + err).slice(-6000)}`)
      reject(Object.assign(error, { stdout: out }))
    })
    child.stdin.on('error', () => {}) // The child may exit before it reads its input.
    child.stdin.end(input)
  })
}
