import { randomBytes } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { createAccount, readAccounts } from "../src/lib/dentist/accounts.mjs";

const email = "superadmin@usj-teledent.test";
const folder = path.resolve(".local-data");

async function main() {
  if ((await readAccounts()).some(account => account.email.toLowerCase() === email)) {
    console.log(`A local account already exists for ${email}.`);
    return;
  }
  const password =
  process.env.SUPER_ADMIN_PASSWORD ||
  randomBytes(24).toString("base64url");
  const filename = path.join(folder, `super-admin-credentials-${randomBytes(6).toString("hex")}.md`);
  await mkdir(folder, { recursive: true, mode: 0o700 });
  await writeFile(filename, `# Local USJ TeleDent super admin\n\nEmail: ${email}\n\nPassword: ${password}\n`, {
    flag: "wx", mode: 0o600,
  });
  let created = false;
  try {
    created = await createAccount({ full_name: "Super administrateur", email, password, role: "super_admin", department: null });
  } finally {
    if (!created) await rm(filename, { force: true });
  }
  if (created) console.log(`Credentials saved to ${filename}`);
  else console.log(`A local account already exists for ${email}.`);
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
