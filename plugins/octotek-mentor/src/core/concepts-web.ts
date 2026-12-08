import type { Concept } from './concept-types'

const JS = ['typescript', 'javascript', 'tsx', 'jsx']
const REACT = ['tsx', 'jsx', 'javascript', 'typescript']

export const WEB_CONCEPTS: readonly Concept[] = [
  {
    id: 'dependency-injection',
    name: 'Dependency injection',
    category: 'Design',
    summary:
      'A function or class receives what it depends on (a client, a clock, a store) instead of creating it.',
    why: 'Tests can pass fakes, and swapping an implementation does not touch the code that uses it.',
    pitfall:
      'Injecting everything everywhere becomes plumbing; inject only what varies or what tests need to replace.',
    languages: [],
    patterns: [
      /constructor\s*\(\s*(private|public|readonly)\s+\w+\s*:/,
      /\bdeps\s*[:=]/,
      /\b(inject|Injectable|provide)\b/
    ]
  },
  {
    id: 'modules',
    name: 'Modules: import and export',
    category: 'Design',
    summary:
      'Each file exports what others may use and imports what it needs, making dependencies explicit.',
    why: 'Small modules with clear exports are easier to test, reuse and reason about.',
    pitfall: 'Circular imports cause values to be `undefined` at load time.',
    languages: [],
    patterns: [
      /^\s*export\s+(default\s+)?(function|const|class|type|interface|async)/m,
      /^\s*from\s+\S+\s+import\s+/m
    ]
  },
  {
    id: 'pure-functions',
    name: 'Pure functions',
    category: 'Design',
    summary:
      'A pure function returns a result from its inputs alone and changes nothing outside itself.',
    why: 'Pure code is trivial to test and safe to reuse, cache or run in parallel.',
    pitfall:
      'Hidden inputs (`Date.now()`, globals) make a function impure even when it looks pure.',
    languages: [],
    patterns: []
  },
  {
    id: 'memoization',
    name: 'Caching and memoization',
    category: 'Design',
    summary: 'Store the result of expensive work by its inputs and reuse it next time.',
    why: 'Repeated calls become almost free.',
    pitfall:
      'A cache without a size limit or expiry is a memory leak; stale entries are a correctness bug.',
    languages: [],
    patterns: [
      /\bcache\s*(\.(get|set|has)|\[|=)/i,
      /@(lru_cache|cache|cached_property)\b/,
      /\bmemoize\b/i
    ]
  },
  {
    id: 'debounce-throttle',
    name: 'Debounce and throttle',
    category: 'Web',
    summary:
      'Debounce waits until events stop before acting; throttle acts at most once per interval.',
    why: 'Typing, scrolling and resize fire many events; acting on each one wastes work and network.',
    pitfall: 'Clear the pending timer when the component goes away, or it fires on dead state.',
    languages: JS,
    patterns: [/\b(debounce|throttle)\w*\s*\(/i, /clearTimeout\s*\(/]
  },
  {
    id: 'http-fetch',
    name: 'Calling an HTTP API',
    category: 'Web',
    summary:
      'A request names a method, URL, headers and body; the response carries a status code and data.',
    why: 'Nearly every app talks to services this way.',
    pitfall: '`fetch` does not throw on 404 or 500: check `response.ok` before reading the body.',
    languages: [...JS, 'python', 'go'],
    patterns: [
      /\bfetch\s*\(/,
      /\baxios\.\w+\s*\(/,
      /requests\.(get|post|put|delete)\s*\(/,
      /http\.(Get|Post|NewRequest)\s*\(/
    ]
  },
  {
    id: 'rest-handlers',
    name: 'Route handlers',
    category: 'Web',
    summary:
      'A server maps a method and path (`GET /users/:id`) to a function that builds the response.',
    why: 'Each endpoint is a small, testable unit with one job.',
    pitfall:
      'Validate params and return the right status code; a 200 with an error body confuses clients.',
    languages: [...JS, 'python', 'go'],
    patterns: [
      /\b(app|router|server)\.(get|post|put|patch|delete)\s*\(\s*['"`]/,
      /@(app|router)\.(get|post|put|delete|route)\(/,
      /export\s+(async\s+)?function\s+(GET|POST|PUT|PATCH|DELETE)\b/,
      /HandleFunc\s*\(/
    ]
  },
  {
    id: 'env-config',
    name: 'Configuration from the environment',
    category: 'Security',
    summary:
      'Settings and secrets come from environment variables instead of being written in code.',
    why: 'The same code runs in dev and production, and secrets stay out of the repository.',
    pitfall:
      'Read and validate config once at startup, and fail loudly when a required value is missing.',
    languages: [],
    patterns: [
      /process\.env\.\w+/,
      /import\.meta\.env\./,
      /os\.(environ|getenv)\b/,
      /os\.Getenv\(/,
      /std::env::var/
    ]
  },
  {
    id: 'sql-parameters',
    name: 'Parameterized SQL queries',
    category: 'Databases',
    summary: 'Values are passed to the database separately from the SQL text (`$1`, `?`, `:name`).',
    why: 'It is the standard defence against SQL injection, and lets the database reuse query plans.',
    pitfall:
      'Building SQL with string concatenation or template strings reopens the injection hole.',
    languages: [],
    patterns: [/\b(SELECT|INSERT|UPDATE|DELETE)\b[\s\S]{0,200}(\$\d|\?|:\w+)/]
  },
  {
    id: 'sql-joins',
    name: 'SQL joins',
    category: 'Databases',
    summary: 'A `JOIN` combines rows from two tables that match on a key.',
    why: 'Related data is stored once and combined when read, instead of copied into every row.',
    pitfall: 'A missing join condition multiplies rows; a `LEFT JOIN` keeps rows with no match.',
    languages: [],
    patterns: [/\b(INNER|LEFT|RIGHT|FULL|CROSS)?\s*JOIN\s+\w+/i]
  },
  {
    id: 'db-migrations',
    name: 'Schema migrations',
    category: 'Databases',
    summary:
      'A migration is a versioned script that changes the database schema one step at a time.',
    why: 'Every environment reaches the same schema in the same order, and changes are reviewed like code.',
    pitfall: 'Never edit a migration that already ran elsewhere; add a new one.',
    languages: [],
    patterns: [
      /\b(CREATE|ALTER|DROP)\s+(TABLE|INDEX|COLUMN)\b/i,
      /\b(up|down)\s*\(\s*(knex|queryRunner|db)\b/,
      /op\.(add_column|create_table)\(/
    ]
  },
  {
    id: 'db-transactions',
    name: 'Transactions',
    category: 'Databases',
    summary: 'A transaction groups several writes so they all happen or none do.',
    why: 'It prevents half-finished updates, like money leaving one account but never arriving in the other.',
    pitfall: 'Long transactions hold locks; keep network calls out of them.',
    languages: [],
    patterns: [/\b(BEGIN|COMMIT|ROLLBACK)\b/, /\.transaction\s*\(/, /\$transaction\s*\(/]
  },
  {
    id: 'orm-queries',
    name: 'Querying through an ORM',
    category: 'Databases',
    summary: 'An ORM maps tables to objects and builds SQL from method calls.',
    why: 'Queries are typed and composable, and common mistakes like injection are avoided.',
    pitfall:
      'Loading related rows one by one in a loop (the N+1 problem) is slow; ask for them in one query.',
    languages: [],
    patterns: [
      /\.(findMany|findUnique|findFirst|createMany|upsert)\s*\(/,
      /\.objects\.(filter|get|all)\(/,
      /session\.(query|execute)\(/
    ]
  },
  {
    id: 'react-state',
    name: 'React state with useState',
    category: 'React',
    summary:
      '`useState` gives a component a value that survives re-renders and a setter that triggers one.',
    why: 'React redraws the UI from state, so the screen always matches the data.',
    pitfall:
      'State updates are not immediate; use the updater form `setX(prev => ...)` when the new value depends on the old.',
    languages: REACT,
    patterns: [/\buseState\s*[<(]/, /\buseReducer\s*\(/]
  },
  {
    id: 'react-effects',
    name: 'Side effects with useEffect',
    category: 'React',
    summary:
      '`useEffect` runs code after render (subscriptions, timers, requests) and its returned function cleans up.',
    why: 'It keeps side effects out of rendering and ties their lifetime to the component.',
    pitfall:
      'A missing dependency reads stale values; a missing cleanup leaks listeners and timers.',
    languages: REACT,
    patterns: [/\buse(Layout)?Effect\s*\(/]
  },
  {
    id: 'react-memo',
    name: 'Memoizing in React',
    category: 'React',
    summary:
      '`useMemo`, `useCallback` and `memo` reuse a value, function or render while their inputs are unchanged.',
    why: 'They avoid recomputing expensive values and keep props stable so children do not re-render.',
    pitfall: 'Memoizing everything costs more than it saves; measure first.',
    languages: REACT,
    patterns: [/\buse(Memo|Callback)\s*\(/, /\bmemo\s*\(/]
  },
  {
    id: 'react-props',
    name: 'Components and props',
    category: 'React',
    summary: 'A component is a function from props (inputs) to UI.',
    why: 'Small components with clear props are reusable and easy to test.',
    pitfall:
      'Passing props through many layers ("prop drilling") is a hint to use context or composition.',
    languages: REACT,
    patterns: [
      /function\s+[A-Z]\w*\s*\(\s*\{[^}]*\}\s*(:\s*\w+)?\s*\)/,
      /const\s+[A-Z]\w*\s*=\s*\(\s*\{[^}]*\}\s*(:\s*\w+)?\s*\)\s*=>/
    ]
  },
  {
    id: 'react-context',
    name: 'React context',
    category: 'React',
    summary:
      'Context passes a value to every component below a provider without threading it through props.',
    why: 'Themes, the current user and stores are needed everywhere; context avoids prop drilling.',
    pitfall: 'Every consumer re-renders when the value changes; keep context values stable.',
    languages: REACT,
    patterns: [/\bcreateContext\s*[<(]/, /\buseContext\s*\(/]
  },
  {
    id: 'react-list-keys',
    name: 'Keys in rendered lists',
    category: 'React',
    summary:
      'Each item rendered from an array needs a stable `key` so React can match items between renders.',
    why: 'Stable keys keep input focus and component state attached to the right row.',
    pitfall: 'Using the array index as key breaks when items are inserted, removed or reordered.',
    languages: REACT,
    patterns: [/\.map\s*\([^)]*\)\s*=>\s*\(?\s*<[\w.]+[^>]*\bkey=/, /\bkey=\{/]
  },
  {
    id: 'custom-hooks',
    name: 'Custom hooks',
    category: 'React',
    summary: 'A function starting with `use` that combines other hooks into reusable behavior.',
    why: 'Logic such as fetching or subscribing is written once and shared by many components.',
    pitfall:
      'Hooks must be called in the same order every render: never inside conditions or loops.',
    languages: REACT,
    patterns: [/(function|const)\s+use[A-Z]\w*\s*[=(]/]
  },
  {
    id: 'unit-tests',
    name: 'Unit tests: arrange, act, assert',
    category: 'Testing',
    summary: 'A test sets up inputs, runs one behavior and checks the result.',
    why: 'Tests catch regressions and document how code is meant to be used.',
    pitfall: 'Testing implementation details makes tests break on every refactor; test behavior.',
    languages: [],
    patterns: [
      /\b(describe|it|test)\s*\(\s*['"`]/,
      /\bexpect\s*\(/,
      /\bassert(\.\w+)?\s*\(/,
      /^\s*def\s+test_\w+/m,
      /func\s+Test\w+\s*\(t\s+\*testing\.T\)/
    ]
  },
  {
    id: 'mocking',
    name: 'Test doubles and mocking',
    category: 'Testing',
    summary:
      'A fake stands in for a slow or external dependency so a test runs fast and predictably.',
    why: 'Tests do not hit the network or real time, so they are fast and do not flake.',
    pitfall: 'Over-mocking tests the mocks; keep real code paths where you can.',
    languages: [],
    patterns: [
      /\b(vi|jest)\.(fn|mock|spyOn)\s*\(/,
      /\b(mock|Mock|MagicMock|patch)\s*\(/,
      /\bsinon\./
    ]
  }
]
