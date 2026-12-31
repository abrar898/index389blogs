# Support — HackTheBox Writeup

**Platform:** Hack The Box · **OS:** Windows · **Difficulty:** Easy · Retired 17 Dec 2022

> Written from public sources after the machine retired — I did not record my own run of this box. Credit to [0xdf's Support walkthrough](https://0xdf.gitlab.io/2022/12/17/htb-support.html) (the box's own author) for the research this write-up is based on. Flags are left out, per Hack The Box's rules. Replace example IPs with your own.

---

## Summary

Support is an Active Directory box. An open SMB share holds a custom .NET tool; reversing it recovers the LDAP bind credentials it uses. Querying LDAP with those finds a password stored in the `info` attribute of a shared account. That account is in a group with `GenericAll` over the domain controller's computer object, which I abuse with resource-based constrained delegation (RBCD) to impersonate the Administrator.

| Stage | Technique |
|---|---|
| Recon | Open SMB share → `UserInfo.exe` (.NET) |
| Access | Reverse the binary → LDAP bind creds |
| Foothold | LDAP `info` field password on shared account → WinRM |
| Root | `GenericAll` on DC → RBCD → impersonate Administrator |

---

## Recon

```bash
nmap -p- --min-rate 10000 10.129.x.x
```

Standard Windows DC ports (53, 88, 135, 139, 389, 445, 5985, …). Null/guest SMB lists a readable `support-tools` share containing `UserInfo.exe.zip`.

## Access — reverse UserInfo.exe

`UserInfo.exe` is a .NET assembly. Decompiling (dnSpy/ILSpy) shows it authenticates to LDAP with a hardcoded username and an obfuscated password that the program XOR/base64-decodes at runtime. Reproducing that decode (or watching it dynamically) yields the LDAP bind credentials for the `ldap` service account.

## Foothold — password in the LDAP `info` field

Authenticating to LDAP with those creds and dumping user objects, one account's `info` attribute holds what is clearly a password:

```bash
ldapsearch -x -H ldap://10.129.x.x -D 'support\ldap' -w '<ldap-pass>' \
  -b 'dc=support,dc=htb' '(objectClass=user)' info
```

That value is the password for the `support` user, who can log in over WinRM:

```bash
evil-winrm -i 10.129.x.x -u support -p '<support-pass>'
```

## Root — GenericAll on the DC → RBCD

BloodHound shows `support` is in **Shared Support Accounts**, which has `GenericAll` on the computer object `DC.SUPPORT.HTB`. With `ms-DS-MachineAccountQuota` at its default (any user may add up to 10 machines), the write access over the DC enables resource-based constrained delegation:

1. Add a controlled computer account (`addcomputer.py` / PowerMad).
2. Set `msDS-AllowedToActOnBehalfOfOtherIdentity` on the DC to the new computer (`rbcd.py`).
3. Request a service ticket impersonating Administrator (`getST.py -impersonate Administrator`).
4. Use that ticket (pass-the-ticket / `secretsdump.py`) to act as Administrator and read `root.txt`.

## How to fix it

- Don't ship credentials inside distributed binaries, and don't leave tool shares world-readable; reversing recovers any embedded secret.
- Never store passwords in LDAP attributes like `info`.
- Remove unnecessary `GenericAll`/write rights over the DC computer object and set `ms-DS-MachineAccountQuota` to 0 so users can't add machines for RBCD.
