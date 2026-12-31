// Versleutelt de PDF-gidsen voor prive/gidsen (repo is openbaar, de gidsen niet).
// AES-256-GCM; de sleutel staat alleen als GIDSEN_SLEUTEL (base64, 32 bytes) in Vercel.
// Gebruik: GIDSEN_SLEUTEL=... node scripts/gidsen-versleutel.mjs <map met de PDF's>
// Nieuwe sleutel: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
import { createCipheriv, randomBytes } from "node:crypto"
import { readFileSync, readdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const map = process.argv[2]
const sleutel = Buffer.from(process.env.GIDSEN_SLEUTEL ?? "", "base64")
if (!map || sleutel.length !== 32) throw new Error("Geef een map mee en zet GIDSEN_SLEUTEL (32 bytes, base64)")
for (const f of readdirSync(map).filter((f) => f.endsWith(".pdf"))) {
  const iv = randomBytes(12)
  const c = createCipheriv("aes-256-gcm", sleutel, iv)
  const data = Buffer.concat([c.update(readFileSync(join(map, f))), c.final()])
  writeFileSync(join("prive/gidsen", `${f}.enc`), Buffer.concat([iv, c.getAuthTag(), data]))
  console.log(f)
}
