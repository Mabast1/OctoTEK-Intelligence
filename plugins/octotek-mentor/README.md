# OctoTEK Mentor

Turns the code your AI agents write into short lessons, so you learn how real work is done while
the agents do it.

When an agent finishes a turn, Mentor picks the most teachable piece of code it changed (skipping
lockfiles, build output and generated files) and writes a lesson about it in the Mentor sidebar
panel. Each lesson is built on how people actually learn to code:

- **Predict first.** Before the explanation you are asked what the code does (PRIMM). Guessing
  first, even wrong, makes the explanation stick.
- **Worked examples with labeled steps.** New concepts get the full walkthrough: what it does, why
  it is written this way, another way it could be done, and the usual mistakes.
- **Fading.** As you master a concept, its lessons switch to "your turn first": you name the steps
  before you see them. Experts learn less from full walkthroughs (the expertise reversal effect).
- **Retrieval practice on a spaced schedule.** Each lesson adds review cards (recall, predict the
  output, spot the bug, put the lines in order). The Review tab brings them back just before you
  would forget, and "Still confusing" brings a lesson's cards back sooner.
- **A concept map.** 65 common concepts (async/await, closures, debouncing, SQL injection, React
  effects and more) are tracked from New to Mastered, so lessons focus on what is new to you.

## Who writes the lessons

Settings → Plugins → OctoTEK Mentor → Who writes the lessons:

| Option                    | What it uses                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------- |
| Claude Code CLI (default) | The `claude` command you already signed in to, run headless with no tools, hooks or MCP     |
| Anthropic API key         | Your key, saved in the app's encrypted secrets, on `claude-opus-5-5` unless you set a model |
| Custom command            | Any command that reads the prompt on stdin and prints the lesson JSON                       |
| Built-in library          | No AI: lessons come from the concept library, so it works offline and costs nothing         |

If the writer fails, the lesson is still written from the built-in library and the panel says why.

## Staying out of the way

Mentor only watches: it never blocks or changes an agent's tool calls. Lessons are written after a
turn settles, at most one per turn and eight per day by default, notifications are off, and the
status bar shows a count instead. Pause it for an hour from the panel or the command palette.

## Privacy

The changed code and the task title are sent only to the lesson writer you choose. Lessons and
review cards stay in the plugin's own storage on this computer. Paths listed under "Never teach
from these paths" in settings are never read.

## Develop

```sh
orca plugin test .     # unit tests for parsing, scheduling, state and the worker
orca plugin check .    # renders the panel in each scenario of src/panel.check.ts
orca plugin validate . # checks the manifest
npx tsc -p .           # type-checks against .orca/types (run `orca plugin types .` first)
orca plugin dev watch . # loads this folder into the app and reloads on save
```
