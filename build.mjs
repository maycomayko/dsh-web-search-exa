import { stripTypeScriptTypes } from 'node:module'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
mkdirSync('lib', { recursive: true })
copyFileSync('src/client.js', 'lib/client.js')
for (const entry of ['index', 'provider', 'contents']) {
  const source = readFileSync('src/' + entry + '.ts', 'utf8')
  const js = stripTypeScriptTypes(source)
  writeFileSync('lib/' + entry + '.js', js.replaceAll(".ts'", ".js'"))
}
