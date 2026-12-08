import type { Concept } from './concept-types'

const JS = ['typescript', 'javascript', 'tsx', 'jsx']
const TS = ['typescript', 'tsx']
const REACT = ['tsx', 'jsx', 'javascript', 'typescript']
const PY = ['python']

export const STACK_CONCEPTS: readonly Concept[] = [
  {
    id: 'regex',
    name: 'Regular expressions',
    category: 'Data',
    summary: 'A pattern language for matching and extracting parts of text.',
    why: 'One regex replaces many lines of manual string scanning.',
    pitfall: 'Regexes get unreadable quickly; name groups, add comments, and test edge cases.',
    languages: [],
    patterns: [
      /\/[^/\n]*(\\[dwsb]|\[[^\]]+\]|\(\?[:<=!])[^/\n]*\/[gimsuy]*/,
      /\bre\.(compile|match|search|sub|findall)\s*\(/,
      /new RegExp\s*\(/,
      /regexp\.(MustCompile|Compile)/
    ]
  },
  {
    id: 'recursion',
    name: 'Recursion',
    category: 'Functions',
    summary:
      'A function that calls itself on a smaller part of the problem until it reaches a base case.',
    why: 'Trees, nested data and divide-and-conquer problems map naturally onto it.',
    pitfall: 'A missing or unreachable base case recurses until the stack overflows.',
    languages: [],
    patterns: []
  },
  {
    id: 'retry-backoff',
    name: 'Retry with backoff',
    category: 'Errors',
    summary:
      'Try an operation again after a temporary failure, waiting longer before each new attempt.',
    why: 'Networks and busy servers fail briefly; a few spaced retries turn those into successes.',
    pitfall:
      'Retry only temporary errors (5xx, timeouts), cap the attempts, and add random jitter.',
    languages: [],
    patterns: [/\b(retry|retries|backoff|maxAttempts)\b/i, /\battempts?\s*[<>]=?/]
  },
  {
    id: 'generators',
    name: 'Iterators and generators',
    category: 'Functions',
    summary: 'A generator (`function*`, `yield`) produces values one at a time, on demand.',
    why: 'Large or endless sequences are processed without building them all in memory.',
    pitfall: 'A generator runs only when consumed; nothing happens until someone iterates it.',
    languages: [...JS, 'python'],
    patterns: [/function\s*\*/, /\byield\b/, /\[Symbol\.(async)?[iI]terator\]/]
  },
  {
    id: 'event-listeners',
    name: 'Events and listeners',
    category: 'Web',
    summary: 'Code subscribes to events (clicks, messages, changes) and reacts when they happen.',
    why: 'Parts of a program stay decoupled: the emitter does not need to know who listens.',
    pitfall:
      'Every subscription needs a matching unsubscribe, or listeners pile up and leak memory.',
    languages: [],
    patterns: [
      /\.(addEventListener|removeEventListener|on|once|off|subscribe)\s*\(\s*['"`\w]/,
      /\bEventEmitter\b/
    ]
  },
  {
    id: 'template-strings',
    name: 'String templates and formatting',
    category: 'Data',
    summary: 'Template literals (`${x}`) and f-strings (`f"{x}"`) put values into text.',
    why: 'They are more readable than concatenation and keep the shape of the final text visible.',
    pitfall:
      'Never build SQL, HTML or shell commands this way from user input: that is how injection happens.',
    languages: [...JS, 'python'],
    patterns: [/`[^`\n]*\$\{[^}]+\}[^`\n]*`/, /\bf["'][^"'\n]*\{[^}]+\}/]
  },
  {
    id: 'escaping-output',
    name: 'Escaping untrusted output',
    category: 'Security',
    summary:
      'Data from users is escaped for the place it is written: HTML, a URL, a shell command, a path.',
    why: 'It prevents cross-site scripting, command injection and path traversal.',
    pitfall:
      '`dangerouslySetInnerHTML`, `innerHTML` and `shell=True` bypass the protection your framework gives you.',
    languages: [],
    patterns: [
      /\b(escape|sanitize|encodeURIComponent|DOMPurify|shlex\.quote|path\.normalize)\b/,
      /dangerouslySetInnerHTML|\.innerHTML\s*=/
    ]
  },
  {
    id: 'auth-tokens',
    name: 'Authentication and tokens',
    category: 'Security',
    summary:
      'A token (session cookie, JWT, API key) proves who is calling; the server checks it on each request.',
    why: 'Each request is verified without sending the password again.',
    pitfall:
      'Check authorization (may this user do this?) as well as authentication (who is this?).',
    languages: [],
    patterns: [/\b(Authorization|Bearer|jwt\.(sign|verify)|bcrypt|argon2|getSession|verifyToken)\b/]
  },
  {
    id: 'list-comprehension',
    name: 'List comprehensions',
    category: 'Python',
    summary: '`[f(x) for x in xs if cond]` builds a list (or dict or set) in one expression.',
    why: 'It is the idiomatic, fast way to transform and filter collections in Python.',
    pitfall: 'Nested comprehensions get unreadable; a loop is better past one level.',
    languages: PY,
    patterns: [
      /\[[^\]\n]+\bfor\b[^\]\n]+\bin\b[^\]\n]+\]/,
      /\{[^}\n]+\bfor\b[^}\n]+\bin\b[^}\n]+\}/
    ]
  },
  {
    id: 'decorators',
    name: 'Decorators',
    category: 'Python',
    summary: 'A decorator (`@something`) wraps a function or class to add behavior around it.',
    why: 'Cross-cutting concerns such as caching, routing and auth stay out of the function body.',
    pitfall: 'Use `functools.wraps` so the wrapped function keeps its name and docstring.',
    languages: [...PY, ...TS],
    patterns: [/^\s*@[\w.]+(\(|$)/m]
  },
  {
    id: 'context-managers',
    name: 'Context managers (with)',
    category: 'Python',
    summary:
      '`with` acquires a resource and guarantees it is released, even when an error is raised.',
    why: 'Files, locks and connections are always closed.',
    pitfall: 'Returning a resource out of the `with` block hands back something already closed.',
    languages: PY,
    patterns: [/^\s*(async\s+)?with\s+[^\n]+\bas\b[^\n]+:/m, /@contextmanager/]
  },
  {
    id: 'dataclasses',
    name: 'Dataclasses and typed models',
    category: 'Python',
    summary:
      '`@dataclass` (or a pydantic model) generates the constructor, equality and repr for a data holder.',
    why: 'Less boilerplate, and type hints document each field.',
    pitfall: 'Mutable defaults need `field(default_factory=list)`, not `= []`.',
    languages: PY,
    patterns: [/@dataclass/, /class\s+\w+\(BaseModel\)/]
  },
  {
    id: 'type-hints',
    name: 'Python type hints',
    category: 'Python',
    summary:
      'Annotations like `def f(x: int) -> str` describe types; tools like mypy and pyright check them.',
    why: 'Mistakes are caught before running, and editors can autocomplete.',
    pitfall: 'Hints are not enforced at runtime; validate external data separately.',
    languages: PY,
    patterns: [/def\s+\w+\([^)]*:\s*\w+[^)]*\)\s*->\s*\w+/]
  },
  {
    id: 'goroutines',
    name: 'Goroutines and channels',
    category: 'Go',
    summary:
      '`go f()` runs a function concurrently; channels pass values between goroutines safely.',
    why: 'Concurrency is cheap and communication replaces shared memory and locks.',
    pitfall: 'A goroutine blocked forever on a channel is a leak; always know how each one ends.',
    languages: ['go'],
    patterns: [/\bgo\s+(func\b|\w+\()/, /\bchan\s+\w+/, /<-\s*\w+/, /sync\.(WaitGroup|Mutex)/]
  },
  {
    id: 'go-errors',
    name: 'Errors as return values (Go)',
    category: 'Go',
    summary:
      'Go functions return an `error` next to their result, and callers check `if err != nil`.',
    why: 'Every failure path is visible in the code instead of hidden in exceptions.',
    pitfall:
      'Wrap errors with context (`fmt.Errorf("load user: %w", err)`) so the cause is traceable.',
    languages: ['go'],
    patterns: [/if\s+err\s*!=\s*nil/, /fmt\.Errorf\([^)]*%w/]
  },
  {
    id: 'defer',
    name: 'defer for cleanup',
    category: 'Go',
    summary: '`defer` schedules a call to run when the function returns.',
    why: 'Cleanup sits right next to the acquisition, so it cannot be forgotten on an early return.',
    pitfall: 'Deferred calls inside a loop only run when the whole function returns.',
    languages: ['go', 'swift'],
    patterns: [/\bdefer\s+\w/]
  },
  {
    id: 'rust-result',
    name: 'Result and the ? operator (Rust)',
    category: 'Rust',
    summary:
      '`Result<T, E>` is either a value or an error; `?` returns the error to the caller early.',
    why: 'Failures are part of the type, so the compiler makes you handle them.',
    pitfall:
      '`unwrap()` turns a recoverable error into a crash; keep it for tests and truly impossible cases.',
    languages: ['rust'],
    patterns: [/Result<[^>]+>/, /\w\)\?;/, /\.unwrap\(\)|\.expect\(/]
  },
  {
    id: 'rust-ownership',
    name: 'Ownership and borrowing (Rust)',
    category: 'Rust',
    summary:
      'Each value has one owner; `&` borrows it to read and `&mut` to change, checked at compile time.',
    why: 'Memory safety and freedom from data races without a garbage collector.',
    pitfall: 'Cloning to silence the borrow checker hides a design problem and costs performance.',
    languages: ['rust'],
    patterns: [/&mut\s+\w/, /\.clone\(\)/, /\bBox<|\bRc<|\bArc</]
  },
  {
    id: 'pattern-matching',
    name: 'Pattern matching',
    category: 'Rust',
    summary:
      '`match` (Rust), `match`/`case` (Python) or `switch` picks a branch by the shape of a value.',
    why: 'Every case is visible in one place, and compilers can check none is missing.',
    pitfall: 'A catch-all branch (`_`, `default`) hides new cases you forgot to handle.',
    languages: ['rust', 'python', ...JS, 'go', 'swift', 'kotlin'],
    patterns: [/\bmatch\s+[\w.&]+\s*\{/, /^\s*match\s+\w[^\n]*:\s*$/m, /\bswitch\s*\(/]
  },
  {
    id: 'shell-safety',
    name: 'Safe shell scripts',
    category: 'Shell',
    summary:
      '`set -euo pipefail` stops a script on the first error, unset variable or failed pipe step.',
    why: 'Without it a script keeps running after a failure and can do damage with empty variables.',
    pitfall: 'Quote every variable (`"$file"`) or paths with spaces break and globs expand.',
    languages: ['shell'],
    patterns: [/set\s+-[euxo]+/, /\|\|\s*exit\b/, /"\$\{?\w+\}?"/]
  },
  {
    id: 'css-flex-grid',
    name: 'Flexbox and grid layout',
    category: 'CSS',
    summary: 'Flexbox lays items out in one direction; grid lays them out in rows and columns.',
    why: 'Layouts adapt to content and screen size without fixed pixel positions.',
    pitfall: 'Use `gap` instead of margins between items; it does not leak outside the container.',
    languages: ['css', 'scss', ...REACT, 'html'],
    patterns: [
      /display\s*:\s*(flex|grid|inline-flex)/,
      /grid-template-(columns|rows)/,
      /\b(flex|grid)(-cols|-rows)?-\w+\b/
    ]
  },
  {
    id: 'responsive-design',
    name: 'Responsive design',
    category: 'CSS',
    summary: 'Media queries and responsive utilities change layout by screen size.',
    why: 'One page works on phones, tablets and desktops.',
    pitfall: 'Design mobile first; adding small-screen fixes afterwards leads to override soup.',
    languages: ['css', 'scss', ...REACT, 'html'],
    patterns: [/@media\s*\(/, /\b(sm|md|lg|xl):[\w-]+/]
  },
  {
    id: 'accessibility',
    name: 'Accessibility',
    category: 'Web',
    summary:
      'Semantic elements, labels and ARIA attributes let assistive technology understand the UI.',
    why: 'Everyone can use the app, including keyboard and screen-reader users, and it is often a legal requirement.',
    pitfall: 'A clickable `div` is invisible to keyboards; use a `button`.',
    languages: [...REACT, 'html'],
    patterns: [/\baria-[a-z]+=/, /\brole=["'{]/, /\balt=/, /<label\b/]
  }
]
