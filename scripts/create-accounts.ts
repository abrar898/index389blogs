/**
 * Create (or reset) the student, author and admin accounts.
 *
 *   npm run accounts:create
 *   npm run accounts:create -- --student=me+student@gmail.com --author=me+author@gmail.com --admin=me@gmail.com
 *
 * Each account gets a fresh random password, printed once in this terminal
 * and never stored anywhere else. If an account with that email already
 * exists, its role is set and its password is replaced — so running this is
 * also how you rotate a leaked password. Needs DIRECT_URL or DATABASE_URL
 * (read from .env.local / .env if they are not already set).
 */
import { existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!url || url.includes("[SENSITIVE]") || url.includes("YOUR_")) {
  console.error("Set DIRECT_URL or DATABASE_URL (Supabase → Connect → ORMs → Prisma) in .env.local first.");
  process.exit(1);
}

const arg = (name: string, fallback: string) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1]?.trim().toLowerCase() || fallback;

const ACCOUNTS = [
  { label: "Student", role: "READER", name: "Student", email: arg("student", "student@index389.com") },
  { label: "Author", role: "AUTHOR", name: "Author", email: arg("author", "author@index389.com") },
  { label: "Admin", role: "ADMIN", name: "Admin", email: arg("admin", "admin@index389.com") },
];

// 20 characters from an unambiguous alphabet, plus a guaranteed symbol and digit.
function generatePassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const body = Array.from(randomBytes(18), (b) => alphabet[b % alphabet.length]).join("");
  return `${body}#${2 + (randomBytes(1)[0] % 8)}`;
}

const prisma = new PrismaClient({ datasourceUrl: url });

async function main() {
  const rows: { label: string; email: string; password: string; action: string }[] = [];

  for (const a of ACCOUNTS) {
    const password = generatePassword();
    const passwordHash = await bcrypt.hash(password, 12);
    const existing = await prisma.user.findUnique({ where: { email: a.email } });

    if (existing) {
      await prisma.user.update({ where: { id: existing.id }, data: { passwordHash, role: a.role, status: "ACTIVE" } });
    } else {
      await prisma.user.create({ data: { email: a.email, name: a.name, passwordHash, role: a.role, status: "ACTIVE" } });
    }
    rows.push({ label: a.label, email: a.email, password, action: existing ? "password reset" : "created" });
  }

  console.log("\nSave these now — they are not stored anywhere else.\n");
  for (const r of rows) {
    console.log(`${r.label.padEnd(8)} ${r.email.padEnd(32)} ${r.password}   (${r.action})`);
  }
  console.log("\nSign in at https://blogs-index389.vercel.app/login\n");
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
