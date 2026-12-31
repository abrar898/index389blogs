# Orion — HackTheBox Writeup

**Platform:** Hack The Box · **OS:** Linux · **Difficulty:** Easy · Retired 23 Jun 2026

> Written from public sources after the machine retired — I did not record my own run of this box. Credit to [0xdf's Orion walkthrough](https://0xdf.gitlab.io/2026/07/14/htb-orion.html) for the research this write-up is based on. Flags are left out, per Hack The Box's rules. Replace example IPs and the listener address with your own.

---

## Summary

Orion runs a Craft CMS site. An unauthenticated RCE in Craft's image-transform endpoint (CVE-2025-32432), built on an object-injection flaw in the underlying Yii framework, lands a shell as `www-data`. The Craft config leaks database credentials; dumping the users table and cracking a bcrypt hash reaches the `adam` account (optional). For root, `inetd` serves telnet, and a classic authentication bypass (CVE-2026-24061) logs in as root by smuggling `-f root` through the `USER` environment variable.

| Stage | Technique |
|---|---|
| Foothold | Craft CMS RCE (CVE-2025-32432) → `www-data` |
| User | DB creds from `.env`, bcrypt hash cracked → `adam` |
| Root | GNU inetutils telnetd auth bypass (CVE-2026-24061) |

---

## Recon

```bash
nmap -p- --min-rate 10000 10.129.x.x
```

SSH (22) and HTTP (80), which redirects to `orion.htb`. The response headers show `X-Powered-By: Craft CMS` behind nginx. Visiting a non-existent path without an extension triggers a Craft debug page that reveals Yii 2.0.51. The control panel is at `/admin`, and its login page footer shows Craft **5.6.16**.

## Foothold — Craft CMS RCE (CVE-2025-32432)

CVE-2025-32432 (added to CISA KEV in March 2026) is an unauthenticated RCE in the `admin/actions/assets/generate-transform` image-transform endpoint. Craft passes user input to the `ImageTransform` constructor without validation, allowing arbitrary object properties via Yii's `as <name>` syntax; combined with CVE-2024-58136 in Yii (`__class` taking precedence over `class`), this instantiates any class with controlled constructor arguments.

The exploit forces Yii's `PhpManager` to load an `itemFile`, which executes it as PHP. First, poison a PHP session file by visiting the dashboard with an extra parameter — the requested URL is stored in `/var/lib/php/sessions/sess_<id>`:

```
GET /index.php?p=admin/dashboard&a=<?php system($_GET['cmd']); ?>
```

Then send the object-injection POST pointing the gadget at that session file. A `ping` confirms execution; swapping in a bash reverse shell returns a shell as `www-data`. Metasploit's `craftcms_preauth_rce_cve_2025_32432` module automates the same chain.

## User — database credentials (optional)

The Craft `.env` in `/var/www/html/craft` holds the database password. It doesn't work for `adam` directly, but it connects to MariaDB:

```bash
mysql -u root -p<password>
# use orion; select username,email,password from users;
```

`adam`'s bcrypt hash cracks quickly with hashcat mode 3200 against rockyou. The password works for both `su - adam` and SSH; `user.txt` is in `adam`'s home.

## Root — telnetd authentication bypass (CVE-2026-24061)

`inetutils-inetd` runs as root (unusual on modern Ubuntu — it had to be installed deliberately) and serves telnet on localhost. The telnetd version is GNU inetutils **2.7**.

CVE-2026-24061 (CISA KEV, January 2026): telnetd passes the client's `USER` environment variable straight to `login`, which treats `-f root` as "already authenticated as root". So:

```bash
USER="-f root" telnet -a localhost
```

logs straight in as root — `root.txt` follows. (A second bug, CVE-2026-32746, a buffer overflow in the same daemon, exists but isn't needed here.)

## How to fix it

- Upgrade Craft CMS to 5.6.17+ (and Yii to 2.0.52+).
- Keep `.env` secrets out of the web root and don't reuse the DB root password elsewhere.
- Remove `inetutils-inetd`/telnetd entirely; it's legacy and this version has a trivial auth bypass. Use SSH instead.
