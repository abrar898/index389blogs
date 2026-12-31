# Cap — HackTheBox Writeup

**Platform:** Hack The Box · **OS:** Linux · **Difficulty:** Easy · Retired 02 Oct 2021

> Written from public sources after the machine retired — I did not record my own run of this box. Credit to [0xdf's Cap walkthrough](https://0xdf.gitlab.io/2021/10/02/htb-cap.html) for the research this write-up is based on. Flags are left out, per Hack The Box's rules. Replace example IPs with your own.

---

## Summary

Cap is about two kinds of "capability". A web dashboard captures network traffic for you, but an insecure direct object reference (IDOR) in the download path lets you read other users' captures — including one with cleartext FTP credentials that also work over SSH. On the host, the Python that runs the capture has the `cap_setuid` Linux capability, which escalates straight to root.

| Stage | Technique |
|---|---|
| Access | IDOR on `/data/<id>` → download another user's PCAP |
| Foothold | FTP creds in the PCAP → reused for SSH |
| Root | `cap_setuid+ep` on `python3` → `setuid(0)` → root shell |

---

## Recon

```bash
nmap -p- --min-rate 10000 10.129.x.x
```

FTP (21), SSH (22), and a Python/Gunicorn web app on 80. The app offers "Security Snapshots" — it runs a packet capture and shows the result at `/data/<id>`.

## Access — IDOR on the capture ID

Your own capture is at a numeric id (e.g. `/data/2`). Changing the id walks to other captures. `/data/0` is an older capture containing real traffic:

```
http://10.129.x.x/data/0   # download its pcap
```

## Foothold — FTP creds from the PCAP

Opening the PCAP in Wireshark and following the FTP stream shows a `USER` / `PASS` login in cleartext for `nathan`. Those credentials work over SSH:

```bash
ssh nathan@10.129.x.x
```

`user.txt` is in `nathan`'s home.

## Root — cap_setuid on python3

The capture feature needs privileges without running the whole service as root, so a Python binary carries a Linux capability. Check for it:

```bash
getcap -r / 2>/dev/null
# /usr/bin/python3.8 = cap_setuid+ep
```

`cap_setuid` lets the process set its UID to 0. Call it, then exec a shell:

```bash
/usr/bin/python3.8 -c 'import os; os.setuid(0); os.system("/bin/bash")'
# whoami -> root
```

Read `root.txt`.

## How to fix it

- Enforce authorization on the download endpoint — tie each capture to its owner and check it, rather than trusting a guessable id (IDOR).
- Don't transmit or store credentials in cleartext; FTP exposes them on the wire.
- Grant the narrowest capability needed. `cap_setuid+ep` on a general-purpose interpreter is equivalent to handing out root; use a tiny dedicated helper or drop the capability after use.
