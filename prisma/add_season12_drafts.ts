/**
 * Adds owner-only drafts for the Hack The Box Season 12 machines.
 * Safe to run again: an entry that already exists is left untouched.
 * This repository is public, so keep solutions out of this file. Write them in
 * the site's editor, and publish each one only after its machine retires.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const MACHINES = [
  { name: "Layover", os: "LINUX", difficulty: "MEDIUM" },
  { name: "Touch", os: "WINDOWS", difficulty: "EASY" },
  { name: "Stream", os: "LINUX", difficulty: "MEDIUM" },
  { name: "Autopilot", os: "WINDOWS", difficulty: "INSANE" },
  { name: "Takeoff", os: "LINUX", difficulty: "HARD" },
  { name: "Unclaimed", os: "WINDOWS", difficulty: "MEDIUM" },
  { name: "RedEye", os: "WINDOWS", difficulty: "HARD" },
  { name: "Handler", os: "WINDOWS", difficulty: "INSANE" },
];

const template = (name: string) => `> **Draft.** ${name} is a Season 12 machine. Keep this unpublished until Hack The Box retires it.

## Summary

_The attack path in three or four sentences._

## Reconnaissance

_Open ports, services and what stood out._

## Initial access

_How you got the first shell, with the commands you ran._

## Privilege escalation

_From the first user to root or Administrator._

## How to fix it

_What the owner of this system should change._
`;

async function main() {
  const author =
    (await prisma.user.findUnique({ where: { email: "abrarjr66@cybervault.local" } })) ??
    (await prisma.user.findFirst({ where: { role: { in: ["AUTHOR", "ADMIN"] } } }));
  if (!author) throw new Error("No author user found in database");

  const category = await prisma.category.findUnique({ where: { slug: "hackthebox-writeups" } });

  for (const m of MACHINES) {
    const slug = `hackthebox-${m.name.toLowerCase()}`;
    const taken =
      (await prisma.article.findUnique({ where: { slug }, select: { id: true } })) ??
      (await prisma.writeUp.findUnique({ where: { slug }, select: { id: true } }));
    if (taken) {
      console.log(`skipped ${slug} (already exists)`);
      continue;
    }

    const title = `${m.name} — HackTheBox Writeup`;
    const summary = `Season 12 machine: ${m.name}. Draft notes, not published.`;
    const content = template(m.name);
    await prisma.$transaction([
      prisma.article.create({
        data: { title, slug, summary, content, status: "DRAFT", visibility: "PRIVATE", authorId: author.id, categoryId: category?.id },
      }),
      prisma.writeUp.create({
        data: {
          title, slug, content, overview: summary, status: "DRAFT", authorId: author.id,
          platform: "HACKTHEBOX", machineName: m.name, difficulty: m.difficulty, os: m.os,
          skillsRequired: "", skillsLearned: "",
        },
      }),
    ]);
    console.log(`added ${slug} (${author.name})`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
