/**
 * The module-list gate: every `hooks/*.ts` and `hooks/*.tsx` file is named somewhere in CONTRIBUTING.md and in docs/how-it-works.md,
 * and every name in the module list of CONTRIBUTING.md or a row of the module table of docs/how-it-works.md is a file in `hooks/`. Plain node, from the mod folder:
 *
 *     node --import ./scripts/ts-resolve.mjs scripts/check-modules.ts
 */
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { docProblems } from './module-docs.ts'

const mod = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const modules = readdirSync(`${mod}/hooks`).filter(name => /\.tsx?$/.test(name)).sort()
const problems: string[] = []
for (const doc of ['CONTRIBUTING.md', 'docs/how-it-works.md']) {
  const text = readFileSync(`${mod}/${doc}`, 'utf8')
  problems.push(...docProblems(doc, text, modules))
}
if (problems.length > 0) {
  console.error(`check-modules: ${problems.length} problem(s):`)
  for (const one of problems) {
    console.error(`  ${one}`)
  }
  process.exit(1)
}
console.log(`check-modules: ${modules.length} modules, each named in CONTRIBUTING.md and docs/how-it-works.md, and no listed name is stale.`)
