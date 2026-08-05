import { mkdir } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { createSolidTransformPlugin } from "@opentui/solid/bun-plugin"

const outfile = resolve("dist/sshagent")

await mkdir(dirname(outfile), { recursive: true })

const result = await Bun.build({
  entrypoints: ["./src/index.tsx"],
  compile: { outfile },
  plugins: [createSolidTransformPlugin()],
})

if (!result.success) {
  for (const log of result.logs) console.error(log)
  process.exit(1)
}

console.log(`Built ${outfile}`)
