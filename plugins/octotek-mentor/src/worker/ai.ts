// Where lessons come from. The default reuses the Claude Code CLI the learner already signs in
// to, run the way Orca runs it for commit messages: headless, no tools, no hooks, no MCP.
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import type { ProviderId } from '../core/types'

export type GenerateOptions = { signal?: AbortSignal; timeoutMs?: number }
export type Generate = (prompt: string, options?: GenerateOptions) => Promise<string>

export const DEFAULT_API_MODEL = 'claude-opus-5-5'
const API_URL = 'https://api.anthropic.com/v1/messages'
const MAX_OUTPUT = 1024 * 1024
const DEFAULT_TIMEOUT = 150_000

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly code: 'not-configured' | 'failed' | 'timeout' | 'aborted' | 'blocked'
  ) {
    super(message)
    this.name = 'ProviderError'
  }
}

function quoteForCmd(arg: string): string {
  return arg === '' || /[\s"&|<>^]/.test(arg) ? `"${arg.replace(/"/g, '""')}"` : arg
}

/** Runs a program with the prompt on stdin and resolves with its stdout. */
export function runWithStdin(
  command: string,
  args: readonly string[],
  input: string,
  options: GenerateOptions & { shell?: boolean } = {}
): Promise<string> {
  return new Promise((resolve, reject) => {
    const windows = process.platform === 'win32'
    const useShell = options.shell ?? windows
    const finalArgs = useShell && windows ? args.map(quoteForCmd) : [...args]
    const child = spawn(command, finalArgs, {
      cwd: tmpdir(),
      env: process.env,
      shell: useShell,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe']
    })
    let stdout = ''
    let stderr = ''
    let settled = false
    const finish = (error: Error | null, value?: string) => {
      if (settled) {
        return
      }
      settled = true
      clearTimeout(timer)
      options.signal?.removeEventListener('abort', onAbort)
      if (error) {
        reject(error)
      } else {
        resolve(value ?? '')
      }
    }
    const onAbort = () => {
      child.kill()
      finish(new ProviderError('Cancelled.', 'aborted'))
    }
    const timer = setTimeout(() => {
      child.kill()
      finish(
        new ProviderError(
          `${command} took longer than ${Math.round((options.timeoutMs ?? DEFAULT_TIMEOUT) / 1000)} s.`,
          'timeout'
        )
      )
    }, options.timeoutMs ?? DEFAULT_TIMEOUT)
    options.signal?.addEventListener('abort', onAbort, { once: true })
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', (chunk: string) => {
      if (stdout.length < MAX_OUTPUT) {
        stdout += chunk
      }
    })
    child.stderr.on('data', (chunk: string) => {
      if (stderr.length < 8192) {
        stderr += chunk
      }
    })
    child.on('error', (error: NodeJS.ErrnoException) => {
      const message =
        error.code === 'ENOENT'
          ? `${command} was not found on PATH. Install it or pick another provider in Settings.`
          : error.message
      finish(new ProviderError(message, error.code === 'ENOENT' ? 'not-configured' : 'failed'))
    })
    child.on('close', (code) => {
      if (code === 0) {
        finish(null, stdout)
      } else {
        finish(
          new ProviderError(
            `${command} exited with ${code}: ${stderr.trim().slice(-400) || stdout.trim().slice(-400)}`,
            'failed'
          )
        )
      }
    })
    child.stdin.on('error', () => undefined)
    child.stdin.end(input)
  })
}

export function claudeCliArgs(model: string): string[] {
  return [
    '-p',
    '--output-format',
    'text',
    ...(model.trim() ? ['--model', model.trim()] : []),
    '--tools',
    '',
    '--permission-mode',
    'dontAsk',
    '--strict-mcp-config',
    '--settings',
    '{"disableAllHooks":true}'
  ]
}

/** One Messages API call with the learner's own key. Raw fetch: a plugin worker ships no npm packages. */
export async function callAnthropicApi(
  prompt: string,
  apiKey: string,
  model: string,
  options: GenerateOptions = {}
): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT)
  const relay = () => controller.abort()
  options.signal?.addEventListener('abort', relay, { once: true })
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2026-10-21'
      },
      body: JSON.stringify({
        model: model.trim() || DEFAULT_API_MODEL,
        max_tokens: 16000,
        output_config: { effort: 'low' },
        messages: [{ role: 'user', content: prompt }]
      })
    })
    const body = (await response.json().catch(() => null)) as {
      content?: { type: string; text?: string }[]
      stop_reason?: string
      error?: { message?: string }
    } | null
    if (!response.ok) {
      const code = response.status === 401 || response.status === 403 ? 'not-configured' : 'failed'
      throw new ProviderError(
        `Anthropic API ${response.status}: ${body?.error?.message ?? response.statusText}`,
        code
      )
    }
    if (body?.stop_reason === 'refusal') {
      throw new ProviderError('The model declined to explain this code.', 'failed')
    }
    const text = (body?.content ?? [])
      .filter((block) => block.type === 'text')
      .map((block) => block.text ?? '')
      .join('')
    if (!text.trim()) {
      throw new ProviderError('The Anthropic API returned no text.', 'failed')
    }
    return text
  } catch (error) {
    if (error instanceof ProviderError) {
      throw error
    }
    if (controller.signal.aborted) {
      throw options.signal?.aborted
        ? new ProviderError('Cancelled.', 'aborted')
        : new ProviderError('The Anthropic API timed out.', 'timeout')
    }
    throw new ProviderError(error instanceof Error ? error.message : String(error), 'failed')
  } finally {
    clearTimeout(timer)
    options.signal?.removeEventListener('abort', relay)
  }
}

export function makeGenerator(
  provider: ProviderId,
  config: { model: string; customCommand: string; apiKey: () => Promise<string | null> }
): Generate | null {
  switch (provider) {
    case 'offline':
      return null
    case 'claude-cli':
      return (prompt, options) =>
        runWithStdin('claude', claudeCliArgs(config.model), prompt, options)
    case 'custom-command':
      return (prompt, options) => {
        const command = config.customCommand.trim()
        if (!command) {
          return Promise.reject(
            new ProviderError('Set a custom command in Settings first.', 'not-configured')
          )
        }
        return runWithStdin(command, [], prompt, { ...options, shell: true })
      }
    case 'anthropic-api':
      return async (prompt, options) => {
        const key = await config.apiKey()
        if (!key) {
          throw new ProviderError(
            'Add an Anthropic API key in the Mentor panel first.',
            'not-configured'
          )
        }
        return callAnthropicApi(prompt, key, config.model, options)
      }
  }
}
