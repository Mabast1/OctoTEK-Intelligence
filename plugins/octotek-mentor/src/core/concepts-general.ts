import type { Concept } from './concept-types'

const JS = ['typescript', 'javascript', 'tsx', 'jsx']
const TS = ['typescript', 'tsx']

export const GENERAL_CONCEPTS: readonly Concept[] = [
  {
    id: 'async-await',
    name: 'async / await',
    category: 'Async',
    summary:
      '`async` functions return a Promise; `await` pauses that function until a Promise settles, without blocking the rest of the program.',
    why: 'It reads top to bottom like ordinary code while still letting slow work (network, disk) run in the background.',
    pitfall:
      'Awaiting inside a loop runs the steps one after another; forgetting `await` lets errors escape your try/catch.',
    languages: [...JS, 'python', 'rust', 'csharp'],
    patterns: [/\basync\s+(function|def|fn|\(|[A-Za-z_$][\w$]*\s*=>)/, /\bawait\s+\S/]
  },
  {
    id: 'promise-all',
    name: 'Running work in parallel',
    category: 'Async',
    summary:
      '`Promise.all` / `asyncio.gather` start several async tasks together and wait for all of them.',
    why: 'Independent requests finish in the time of the slowest one instead of the sum of all of them.',
    pitfall:
      '`Promise.all` rejects as soon as one task fails; use `Promise.allSettled` when you need every result.',
    languages: [...JS, 'python'],
    patterns: [/Promise\.(all|allSettled|race|any)\s*\(/, /asyncio\.gather\s*\(/]
  },
  {
    id: 'promise-chain',
    name: 'Promises and .then chains',
    category: 'Async',
    summary:
      'A Promise stands for a value that arrives later; `.then` and `.catch` attach what happens next.',
    why: 'It is the building block under async/await and how many libraries expose async results.',
    pitfall: 'A `.then` without a returned value or a `.catch` silently drops results or errors.',
    languages: JS,
    patterns: [/\.then\s*\(/, /new Promise\s*\(/]
  },
  {
    id: 'abort-timeout',
    name: 'Cancellation and timeouts',
    category: 'Async',
    summary: 'An `AbortController` (or a context/deadline) lets slow work be stopped from outside.',
    why: 'Without it a stuck request holds memory and sockets forever and the UI cannot recover.',
    pitfall: 'Pass the signal all the way down; an abort only stops code that checks the signal.',
    languages: [...JS, 'go'],
    patterns: [
      /AbortController|AbortSignal|signal\s*:/,
      /context\.With(Timeout|Cancel|Deadline)/,
      /setTimeout\s*\(/
    ]
  },
  {
    id: 'try-catch',
    name: 'Handling errors with try / catch',
    category: 'Errors',
    summary:
      'Code that might fail runs in `try`; `catch` decides what to do when it does; `finally` always runs.',
    why: 'Failures are handled at the place that knows how to recover, instead of crashing the whole program.',
    pitfall:
      'Catching and ignoring (`catch {}`) hides bugs; catch only what you can handle and rethrow the rest.',
    languages: [...JS, 'python', 'java', 'csharp', 'kotlin', 'swift'],
    patterns: [/\btry\s*\{/, /\bcatch\s*(\(|\{)/, /^\s*try:\s*$/m, /^\s*except\b/m]
  },
  {
    id: 'custom-errors',
    name: 'Custom error types',
    category: 'Errors',
    summary: 'A class that extends `Error` (or `Exception`) names one kind of failure.',
    why: 'Callers can tell failures apart (`instanceof NotFoundError`) and react to each one differently.',
    pitfall:
      'Set `name` and keep the original error as `cause`, or the stack trace that explains the failure is lost.',
    languages: [...JS, 'python', 'java', 'csharp'],
    patterns: [
      /class\s+\w+\s+extends\s+\w*Error\b/,
      /class\s+\w+\((\w+)?(Exception|Error)\)/,
      /new\s+Error\s*\([^)]*cause/
    ]
  },
  {
    id: 'guard-clause',
    name: 'Guard clauses and early returns',
    category: 'Design',
    summary:
      'Check the bad cases first and return early, so the main path is not nested inside `if`s.',
    why: 'Flat code is easier to read and review; each guard documents an assumption.',
    pitfall:
      'Too many returns spread over a long function become hard to follow; keep the function short.',
    languages: [],
    patterns: [
      /^\s*if\s*\(?[^\n]{1,80}\)?\s*\{?\s*return\b/m,
      /^\s*if\s+not\s+[^\n]+:\s*\n\s*return\b/m
    ]
  },
  {
    id: 'array-methods',
    name: 'map / filter / reduce',
    category: 'Functions',
    summary:
      'Array methods that build a new list by transforming (`map`), keeping (`filter`) or combining (`reduce`) items.',
    why: 'They state the intent of a loop in one word and never mutate the original array.',
    pitfall:
      '`reduce` gets unreadable fast; a plain loop is often clearer for complex accumulation.',
    languages: JS,
    patterns: [/\.(map|filter|reduce|flatMap|some|every|find|findIndex)\s*\(/]
  },
  {
    id: 'closures',
    name: 'Closures',
    category: 'Functions',
    summary:
      'A function that remembers the variables of the scope it was created in, even after that scope has returned.',
    why: 'It is how callbacks, factories and private state work without classes.',
    pitfall:
      'A closure keeps everything it captures alive; stale captured values are a common React bug.',
    languages: [...JS, 'python', 'go', 'rust'],
    patterns: [
      /return\s+(function\b|\([^)]*\)\s*=>|async\s*\(|\w+\s*=>)/,
      /return\s+lambda\b/,
      /move\s*\|/
    ]
  },
  {
    id: 'higher-order-functions',
    name: 'Higher-order functions',
    category: 'Functions',
    summary: 'Functions that take other functions as arguments or return them.',
    why: 'They separate what varies (the callback) from what stays the same (the loop, retry or wrapper).',
    pitfall: 'Deep stacks of wrappers make stack traces and types hard to read.',
    languages: [...JS, 'python'],
    patterns: [
      /\(\s*\w+\s*:\s*\([^)]*\)\s*=>/,
      /function\s+\w+\s*\([^)]*(callback|fn|handler)\b/,
      /\bdef\s+\w+\([^)]*\bfunc\b/
    ]
  },
  {
    id: 'destructuring',
    name: 'Destructuring',
    category: 'Data',
    summary: 'Pull fields out of an object or array into variables in one statement.',
    why: 'Function signatures document which fields they use, and defaults sit next to the names.',
    pitfall: 'Destructuring `undefined` throws; give a default (`= {}`) for optional arguments.',
    languages: JS,
    patterns: [
      /(const|let|var)\s*\{[^}]+\}\s*=/,
      /(const|let|var)\s*\[[^\]]+\]\s*=/,
      /\(\s*\{[^}]+\}\s*(:|\)|=)/
    ]
  },
  {
    id: 'spread-immutability',
    name: 'Immutable updates with spread',
    category: 'Data',
    summary:
      '`{ ...obj, key: value }` and `[...arr, item]` make a changed copy instead of editing the original.',
    why: 'Code that holds the old value is not surprised by changes; React and Redux rely on new references to notice updates.',
    pitfall: 'Spread is shallow: nested objects are still shared with the original.',
    languages: JS,
    patterns: [/\{\s*\.\.\.\w+/, /\[\s*\.\.\.\w+/]
  },
  {
    id: 'optional-chaining',
    name: 'Optional chaining and nullish coalescing',
    category: 'Data',
    summary:
      '`a?.b` stops at `null`/`undefined` instead of throwing; `x ?? fallback` uses the fallback only for `null`/`undefined`.',
    why: 'It handles missing data in one expression without nested `if` checks.',
    pitfall: '`||` also replaces `0` and `""`; use `??` when those are valid values.',
    languages: JS,
    patterns: [/\?\.[\w[(]/, /\?\?/]
  },
  {
    id: 'maps-sets',
    name: 'Map and Set',
    category: 'Data',
    summary:
      'A `Map` looks values up by key; a `Set` holds unique values. Both answer "is it there?" in constant time.',
    why: 'Looking things up in a Map instead of scanning an array turns O(n²) loops into O(n).',
    pitfall:
      'Object keys are compared by reference, so two equal-looking objects are different keys.',
    languages: [...JS, 'python', 'go', 'rust', 'java'],
    patterns: [/new\s+(Map|Set|WeakMap)\s*[<(]/, /\bset\(\s*[\w[]/, /HashMap|HashSet|make\(map\[/]
  },
  {
    id: 'sorting-comparators',
    name: 'Sorting with a comparator',
    category: 'Data',
    summary:
      'A comparator returns negative, zero or positive to say which of two items comes first.',
    why: 'One sort call handles any ordering: by date, by name, then by id.',
    pitfall:
      'JavaScript `sort()` with no comparator sorts numbers as strings, and it sorts in place.',
    languages: [...JS, 'python'],
    patterns: [
      /\.sort\s*\(\s*\(?\s*\w+\s*,\s*\w+/,
      /\.(toSorted|localeCompare)\s*\(/,
      /sorted\([^)]*key\s*=/
    ]
  },
  {
    id: 'generics',
    name: 'Generics',
    category: 'Types',
    summary:
      'A type parameter (`<T>`) lets one function or type work with many types while keeping them linked.',
    why: 'You write the logic once and the compiler still knows that `first<T>(xs: T[])` returns a `T`.',
    pitfall:
      'A generic that is used only once adds noise; reach for it when two places must share a type.',
    languages: [...TS, 'java', 'csharp', 'rust', 'go', 'swift', 'kotlin'],
    patterns: [
      /\b(function|class|interface|type)\s+\w+\s*<\s*[A-Z]\w*/,
      /<\s*[A-Z]\w*\s+extends\s+/,
      /\bfn\s+\w+\s*<[A-Z]/,
      /func\s+\w+\[[A-Z]\w*\s+\w+\]/
    ]
  },
  {
    id: 'union-types',
    name: 'Union and discriminated union types',
    category: 'Types',
    summary:
      'A union (`A | B`) says a value is one of several shapes; a shared tag field (`kind`) tells them apart.',
    why: 'The compiler forces every case to be handled, so a new case cannot be forgotten.',
    pitfall: 'Without a tag field, telling the shapes apart needs fragile `in` checks.',
    languages: TS,
    patterns: [
      /type\s+\w+\s*=\s*\|?\s*\{[^}]*(kind|type|status)\s*:\s*['"]/,
      /:\s*['"]\w+['"]\s*\|\s*['"]\w+['"]/
    ]
  },
  {
    id: 'type-guards',
    name: 'Type guards and narrowing',
    category: 'Types',
    summary:
      'A check like `typeof x === "string"` or a function returning `x is Foo` narrows a value\'s type in that branch.',
    why: 'Data from outside (JSON, user input) is `unknown` until you prove its shape.',
    pitfall:
      'A guard that lies (`return true`) silences the compiler and moves the crash to runtime.',
    languages: TS,
    patterns: [
      /\)\s*:\s*\w+\s+is\s+\w+/,
      /typeof\s+\w+(\.\w+)*\s*===?\s*['"]/,
      /\binstanceof\b/,
      /\bunknown\b/
    ]
  },
  {
    id: 'interfaces-types',
    name: 'Describing data with interfaces and types',
    category: 'Types',
    summary: 'An `interface` or `type` names the shape of an object: its fields and their types.',
    why: 'The shape is checked everywhere it is used, and editors can autocomplete it.',
    pitfall: 'Types vanish at runtime; data from the network still needs validation.',
    languages: TS,
    patterns: [/^\s*(export\s+)?interface\s+\w+/m, /^\s*(export\s+)?type\s+\w+\s*=\s*\{/m]
  },
  {
    id: 'schema-validation',
    name: 'Validating input with a schema',
    category: 'Security',
    summary:
      'A schema (zod, pydantic, JSON Schema) checks that untrusted data has the expected shape before it is used.',
    why: 'Bad input is rejected at the edge with a clear message instead of failing deep inside.',
    pitfall:
      'Validate once at the boundary; re-validating everywhere hides where data really enters.',
    languages: [...JS, 'python'],
    patterns: [
      /\bz\.(object|string|number|array|enum|union)\s*\(/,
      /\.(safeParse|parse)\s*\(/,
      /BaseModel\)/,
      /\bajv\b|\bJoi\./
    ]
  },
  {
    id: 'classes',
    name: 'Classes and encapsulation',
    category: 'Objects',
    summary:
      'A class bundles data with the methods that work on it; `private` fields hide details from callers.',
    why: 'Callers depend on a small public surface, so internals can change safely.',
    pitfall:
      'Classes for things that are just functions add ceremony; prefer plain functions when there is no state.',
    languages: [],
    patterns: [
      /^\s*(export\s+)?(abstract\s+)?class\s+\w+/m,
      /\b(private|protected|readonly)\s+\w+/,
      /#\w+\s*[=;]/
    ]
  }
]
