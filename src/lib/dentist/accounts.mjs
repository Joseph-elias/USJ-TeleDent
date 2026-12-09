import { createHash, randomUUID } from "node:crypto";
import { mkdir, open, readFile, readdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { hashPassword } from "./password.mjs";

/** @typedef {{ id: string, full_name: string, email: string, password_hash: string } &
 * ({ role?: "dentist", department: string } | { role: "super_admin", department: null })} DentistAccount */

/** @param {string} filename @param {unknown} fallback */
async function readJson(filename, fallback) {
  try { return JSON.parse(await readFile(filename, "utf8")); }
  catch (error) { if (error.code === "ENOENT") return fallback; throw error; }
}

/** @returns {Promise<DentistAccount[]>} */
export async function readAccounts() {
  const root = path.join(process.cwd(), ".local-data");
  const directory = path.join(root, "dentist-accounts");
  const legacy = await readJson(path.join(root, "dentists.json"), []);
  if (!Array.isArray(legacy)) throw new Error("Invalid local dentist account file");
  let names = [];
  try { names = await readdir(directory); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
  const created = await Promise.all(names.filter(name => /^[a-f0-9]{64}\.json$/.test(name))
    .map(name => readJson(path.join(directory, name), null)));
  return [...legacy, ...created.filter(Boolean)];
}

/** @param {{ full_name: string, email: string, password: string } &
 * ({ role: "dentist", department: string } | { role: "super_admin", department: null })} input */
export async function createAccount(input) {
  const email = input.email.trim().toLowerCase();
  if ((await readAccounts()).some(account => account.email.trim().toLowerCase() === email)) return false;
  const directory = path.join(process.cwd(), ".local-data", "dentist-accounts");
  const filename = path.join(directory, `${createHash("sha256").update(email).digest("hex")}.json`);
  const account = {
    id: randomUUID(), full_name: input.full_name, email, role: input.role,
    department: input.department, password_hash: await hashPassword(input.password),
  };
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const temporary = path.join(directory, `.${account.id}.tmp`);
  const lockPath = `${filename}.lock`;
  let lock;
  try { lock = await open(lockPath, "wx", 0o600); }
  catch (error) { if (error.code === "EEXIST") return false; throw error; }
  try {
    if (await readJson(filename, null)) return false;
    const file = await open(temporary, "wx", 0o600);
    try { await file.writeFile(JSON.stringify(account), "utf8"); await file.sync(); }
    finally { await file.close(); }
    await rename(temporary, filename);
    return true;
  } finally {
    try { await Promise.all([rm(temporary, { force: true }), lock.close()]); }
    finally { await rm(lockPath, { force: true }); }
  }
}
