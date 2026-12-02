/**
 * The module names of the docs: which `hooks/` files a doc names, and which names it keeps for a file that is gone.
 * Pure text work; `check-modules.ts` reads the files and calls it.
 */

const NAME = /`([a-z][a-z0-9-]*\.tsx?)`/g

/**
 * The module names a doc lists: every backticked `name.ts(x)` of a table row (`| \`name.ts\` | ...`) and of a list
 * line of the form `- Label: \`a.ts\`, \`b.ts\``. A name in prose is not listed, so it may name a script or a test.
 */
export function listedNames(text: string): string[] {
  const out: string[] = []
  for (const line of text.split('\n')) {
    const isRow = /^\|\s*`[a-z][a-z0-9-]*\.tsx?`\s*\|/.test(line)
    const isList = /^- [^`:]+: `[a-z][a-z0-9-]*\.tsx?`/.test(line)
    if (isRow || isList) {
      out.push(...[...(isRow ? line.slice(0, line.indexOf('|', 1 + line.indexOf('|'))) : line).matchAll(NAME)].map(one => one[1]!))
    }
  }

  return out
}

/** The names a doc mentions anywhere in backticks. */
export function namedAnywhere(text: string): Set<string> {
  return new Set([...text.matchAll(NAME)].map(one => one[1]!))
}

/** The problems of one doc: a module it never names, and a listed name that is no module. */
export function docProblems(doc: string, text: string, modules: readonly string[]): string[] {
  const named = namedAnywhere(text)
  const problems = modules.filter(one => !named.has(one)).map(one => `${doc} does not name hooks/${one}`)
  for (const name of new Set(listedNames(text))) {
    if (!modules.includes(name)) {
      problems.push(`${doc} lists ${name}, which is no file in hooks/`)
    }
  }

  return problems
}
