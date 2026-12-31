/**
 * Inserts the 12 retired-machine write-ups as PUBLISHED / PUBLIC content.
 * Content is read verbatim from content/writeups/htb-<machine>.md.
 * Idempotent: upserts by slug, so re-running updates in place.
 *
 *   npx tsx prisma/insert_retired_machines.ts
 */
import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type Machine = {
  file: string;
  slug: string;
  title: string;
  machineName: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  os: "LINUX" | "WINDOWS";
  skillsRequired: string;
  skillsLearned: string;
  overview: string;
  readingTimeMinutes: number;
};

const MACHINES: Machine[] = [
  {
    file: "htb-reactor.md",
    slug: "hackthebox-reactor",
    title: "Reactor — HackTheBox Writeup",
    machineName: "Reactor",
    difficulty: "EASY",
    os: "LINUX",
    skillsRequired: "Nmap, web enumeration, source review",
    skillsLearned: "Web foothold, credential discovery, Linux privilege escalation",
    overview:
      "Retired easy Linux machine. Written from public sources after retirement, crediting 0xdf's walkthrough. Flags omitted per HTB rules.",
    readingTimeMinutes: 8,
  },
  {
    file: "htb-devhub.md",
    slug: "hackthebox-devhub",
    title: "DevHub — HackTheBox Writeup",
    machineName: "DevHub",
    difficulty: "MEDIUM",
    os: "LINUX",
    skillsRequired: "Web enumeration, source review, Linux enumeration",
    skillsLearned: "Application foothold, pivoting, privilege escalation",
    overview:
      "Retired medium Linux machine. Written from public sources after retirement, crediting 0xdf's walkthrough. Flags omitted per HTB rules.",
    readingTimeMinutes: 10,
  },
  {
    file: "htb-orion.md",
    slug: "hackthebox-orion",
    title: "Orion — HackTheBox Writeup",
    machineName: "Orion",
    difficulty: "EASY",
    os: "LINUX",
    skillsRequired: "Nmap, service enumeration",
    skillsLearned: "Foothold via exposed service, Linux privilege escalation",
    overview:
      "Retired easy Linux machine (non-competitive release). Written from public sources after retirement, crediting 0xdf's walkthrough. Flags omitted per HTB rules.",
    readingTimeMinutes: 8,
  },
  {
    file: "htb-checkpoint.md",
    slug: "hackthebox-checkpoint",
    title: "Checkpoint — HackTheBox Writeup",
    machineName: "Checkpoint",
    difficulty: "MEDIUM",
    os: "WINDOWS",
    skillsRequired: "Windows/AD enumeration, web enumeration",
    skillsLearned: "Windows foothold, Active Directory privilege escalation",
    overview:
      "Retired medium Windows machine. Written from public sources after retirement, crediting 0xdf's walkthrough. Flags omitted per HTB rules.",
    readingTimeMinutes: 11,
  },
  {
    file: "htb-nimbus.md",
    slug: "hackthebox-nimbus",
    title: "Nimbus — HackTheBox Writeup",
    machineName: "Nimbus",
    difficulty: "HARD",
    os: "LINUX",
    skillsRequired: "SSRF, cloud/AWS tooling, YAML/pickle deserialization, container escapes",
    skillsLearned:
      "SSRF to IMDS credentials, SQS + PyYAML RCE, cloud-emulator abuse, privileged CodeBuild + modprobe host escape",
    overview:
      "Retired hard Linux machine built around an emulated AWS environment. Written from public sources after retirement, crediting 0xdf's walkthrough. Flags omitted per HTB rules.",
    readingTimeMinutes: 14,
  },
  {
    file: "htb-silentium.md",
    slug: "hackthebox-silentium",
    title: "Silentium — HackTheBox Writeup",
    machineName: "Silentium",
    difficulty: "EASY",
    os: "LINUX",
    skillsRequired: "Web API testing, Flowise, Docker, Gogs",
    skillsLearned:
      "CVE-2025-58434 account takeover, CVE-2025-59528 RCE, password reuse, CVE-2025-8110 Gogs symlink write",
    overview:
      "Retired easy Linux machine running Flowise. Written from public sources after retirement, crediting 0xdf's walkthrough. Flags omitted per HTB rules.",
    readingTimeMinutes: 11,
  },
  {
    file: "htb-smarthire.md",
    slug: "hackthebox-smarthire",
    title: "SmartHire — HackTheBox Writeup",
    machineName: "SmartHire",
    difficulty: "MEDIUM",
    os: "LINUX",
    skillsRequired: "MLflow, Python pickle, sudo analysis",
    skillsLearned:
      "MLflow default creds, PyFunc pickle deserialization (CVE-2024-37054), site.addsitedir .pth privesc",
    overview:
      "Retired medium Linux machine hosting an MLflow-backed résumé scorer. Written from public sources after retirement, crediting 0xdf's walkthrough. Flags omitted per HTB rules.",
    readingTimeMinutes: 11,
  },
  {
    file: "htb-abducted.md",
    slug: "hackthebox-abducted",
    title: "Abducted — HackTheBox Writeup",
    machineName: "Abducted",
    difficulty: "MEDIUM",
    os: "LINUX",
    skillsRequired: "Samba, SMB enumeration, rclone, systemd, polkit",
    skillsLearned:
      "CVE-2026-4480 Samba print RCE, rclone password reveal, wide-links abuse, smbd drop-in + polkit root",
    overview:
      "Retired medium Linux machine running Samba. Written from public sources after retirement, crediting 0xdf's walkthrough. Flags omitted per HTB rules.",
    readingTimeMinutes: 12,
  },
  {
    file: "htb-principal.md",
    slug: "hackthebox-principal",
    title: "Principal — HackTheBox Writeup",
    machineName: "Principal",
    difficulty: "MEDIUM",
    os: "LINUX",
    skillsRequired: "JWT/JWE, pac4j, SSH certificates",
    skillsLearned:
      "CVE-2026-29000 pac4j JWE forgery, SSH password spray, SSH CA certificate signing for root",
    overview:
      "Retired medium Linux machine with a pac4j JWT app. Written from public sources after retirement, crediting 0xdf's walkthrough. Flags omitted per HTB rules.",
    readingTimeMinutes: 11,
  },
  {
    file: "htb-support.md",
    slug: "hackthebox-support",
    title: "Support — HackTheBox Writeup",
    machineName: "Support",
    difficulty: "EASY",
    os: "WINDOWS",
    skillsRequired: "SMB, .NET reversing, LDAP, Active Directory",
    skillsLearned: ".NET credential recovery, LDAP info-field password, GenericAll + RBCD to Administrator",
    overview:
      "Retired easy Windows/AD machine. Written from public sources after retirement, crediting 0xdf's walkthrough. Flags omitted per HTB rules.",
    readingTimeMinutes: 9,
  },
  {
    file: "htb-cap.md",
    slug: "hackthebox-cap",
    title: "Cap — HackTheBox Writeup",
    machineName: "Cap",
    difficulty: "EASY",
    os: "LINUX",
    skillsRequired: "Web IDOR, Wireshark, Linux capabilities",
    skillsLearned: "IDOR pcap access, cleartext FTP creds, cap_setuid privilege escalation",
    overview:
      "Retired easy Linux machine. Written from public sources after retirement, crediting 0xdf's walkthrough. Flags omitted per HTB rules.",
    readingTimeMinutes: 7,
  },
  {
    file: "htb-twomillion.md",
    slug: "hackthebox-twomillion",
    title: "TwoMillion — HackTheBox Writeup",
    machineName: "TwoMillion",
    difficulty: "EASY",
    os: "LINUX",
    skillsRequired: "Web API testing, JS deobfuscation, kernel exploits",
    skillsLearned:
      "Invite-code challenge, API privilege escalation, command injection, CVE-2023-0386 OverlayFS root",
    overview:
      "Retired easy Linux machine recreating the old HTB site. Written from public sources after retirement, crediting 0xdf's walkthrough. Flags omitted per HTB rules.",
    readingTimeMinutes: 10,
  },
];

async function main() {
  console.log(`Inserting ${MACHINES.length} retired-machine write-ups...`);

  let author = await prisma.user.findUnique({
    where: { email: "abrarjr66@cybervault.local" },
  });
  if (!author) {
    author = await prisma.user.findFirst({ where: { role: { in: ["AUTHOR", "ADMIN"] } } });
  }
  if (!author) throw new Error("No author user found in database");
  console.log(`Using author: ${author.name} (${author.email})`);

  let category = await prisma.category.findUnique({ where: { slug: "hackthebox-writeups" } });
  if (!category) {
    category = await prisma.category.findFirst({
      where: { slug: { in: ["write-ups", "lab-writeups"] } },
    });
  }

  const tags = await prisma.tag.findMany({
    where: { slug: { in: ["hack-the-box", "linux", "privilege-escalation", "web-security", "cve"] } },
  });

  const contentDir = path.join(__dirname, "..", "content", "writeups");

  for (const m of MACHINES) {
    const content = fs.readFileSync(path.join(contentDir, m.file), "utf-8");
    const cover = `/covers/${m.slug}.webp`;

    await prisma.writeUp.upsert({
      where: { slug: m.slug },
      update: {
        title: m.title,
        platform: "HACKTHEBOX",
        machineName: m.machineName,
        difficulty: m.difficulty,
        os: m.os,
        skillsRequired: m.skillsRequired,
        skillsLearned: m.skillsLearned,
        overview: m.overview,
        content,
        coverImage: cover,
        authorId: author.id,
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
      create: {
        title: m.title,
        slug: m.slug,
        platform: "HACKTHEBOX",
        machineName: m.machineName,
        difficulty: m.difficulty,
        os: m.os,
        skillsRequired: m.skillsRequired,
        skillsLearned: m.skillsLearned,
        overview: m.overview,
        content,
        coverImage: cover,
        authorId: author.id,
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });

    const article = await prisma.article.upsert({
      where: { slug: m.slug },
      update: {
        title: m.title,
        subtitle: `Boot-to-root walkthrough: ${m.machineName} (Hack The Box)`,
        summary: m.overview,
        content,
        coverImage: cover,
        authorId: author.id,
        categoryId: category?.id,
        status: "PUBLISHED",
        visibility: "PUBLIC",
        readingTimeMinutes: m.readingTimeMinutes,
        publishedAt: new Date(),
      },
      create: {
        title: m.title,
        slug: m.slug,
        subtitle: `Boot-to-root walkthrough: ${m.machineName} (Hack The Box)`,
        summary: m.overview,
        content,
        coverImage: cover,
        authorId: author.id,
        categoryId: category?.id,
        status: "PUBLISHED",
        visibility: "PUBLIC",
        readingTimeMinutes: m.readingTimeMinutes,
        publishedAt: new Date(),
      },
    });

    for (const tag of tags) {
      await prisma.articleTag.upsert({
        where: { articleId_tagId: { articleId: article.id, tagId: tag.id } },
        update: {},
        create: { articleId: article.id, tagId: tag.id },
      });
    }

    console.log(`  [ok] ${m.title} (${m.slug})`);
  }

  console.log("Done.");
}

main()
  .catch((e) => {
    console.error("Error inserting retired-machine write-ups:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
