# Checkpoint — HackTheBox Writeup

**Platform:** Hack The Box · **OS:** Windows · **Difficulty:** Medium · Retired 24 Oct 2026

> Written from public sources after the machine retired — I did not record my own run of this box. Credit to [0xdf's Checkpoint walkthrough](https://0xdf.gitlab.io/2026/10/24/htb-checkpoint.html) for the research this write-up is based on. Flags are left out, per Hack The Box's rules. This is an assume-breach Active Directory box; replace example IPs with your own.

---

## Summary

Checkpoint is an assume-breach Active Directory box. The starting account has unusual rights over the AD Recycle Bin, letting me restore a deleted user that still has the organisation's default password. That user can write to a share where a sync job installs VS Code extensions, so a malicious `.vsix` gives a shell. BadSuccessor is patched here, but the related **BetterSuccessor** technique still works where I can write to the target account, yielding its NTLM hash. That account reads a share of VMware backups, and `vmkatz` pulls a local Administrator hash out of a memory snapshot — reused by the domain Administrator.

| Stage | Technique |
|---|---|
| Start | Given creds `alex.turner` (assume breach) |
| Auth | Restore deleted `mark.davies` from AD Recycle Bin, default password |
| Shell | Malicious VS Code extension in `DevDrop` share → `ryan.brooks` |
| Pivot | BetterSuccessor (dMSA) with GenericWrite → `svc_deploy` |
| Root | `vmkatz` on VMware snapshot → Administrator hash reuse |

---

## Recon

Provided scenario credentials: `alex.turner / Checkpoint2024!`. The target is a Server 2025 domain controller, `DC01.checkpoint.htb`. Generate hosts and krb5 files with netexec and validate the creds (they work for SMB and LDAP, not WinRM).

The `DevDrop` share is readable and is described as a VS Code extensions share for approved `.vsix` packages — a strong hint that uploads get installed. `alex.turner` can't write to it yet.

Listing writable objects with bloodyAD shows the unusual rights:

```bash
bloodyAD --host DC01.checkpoint.htb -d checkpoint.htb -u alex.turner -p Checkpoint2024! get writable
```

- `CREATE_CHILD` on the Employees OU
- write on the **Deleted Objects** container (rare)
- `WRITE` over a deleted user, Mark Davies
- plus the domain's `Reanimate-Tombstones` right

## Auth — reanimate a deleted account

Those three rights together (write on the deleted object, create-child on the target OU, and reanimate-tombstones) allow restoring the deleted account:

```bash
bloodyAD --host DC01.checkpoint.htb -d checkpoint.htb -u alex.turner -p Checkpoint2024! set restore mark.davies
```

A restored object keeps its old attributes, and the organisation default `Checkpoint2024!` still works for `mark.davies`.

## Shell — malicious VS Code extension

`mark.davies` has write access to `DevDrop`. Scaffold an extension (`yo code`), put a Node reverse shell in `activate()`, set `"activationEvents": ["onStartupFinished"]` and the `engines.vscode` to match the version named on the share (`^1.118.0`), then package it with `vsce package`. Spawn `cmd.exe` (not `sh`) since the sync job runs on Windows. Upload the `.vsix`:

```bash
smbclient //checkpoint.htb/devdrop -U mark.davies%Checkpoint2024!
smb: \> put ext-0.0.1.vsix
```

After a couple of minutes the sync job installs it and a shell returns as `ryan.brooks`. `user.txt` is on their desktop.

## Pivot — BetterSuccessor to `svc_deploy`

`ryan.brooks` can create dMSAs in the `DMSAHolder` OU and has `GenericWrite` over `svc_deploy`. The original BadSuccessor (CVE-2025-53779) is patched on this build, but BetterSuccessor still works when you can write to *both* sides of the dMSA migration link. Using a delegation TGT for `ryan.brooks` (Rubeus `tgtdeleg`), bloodyAD's `add badSuccessor` creates the dMSA and completes the link, dumping `svc_deploy`'s NTLM hash:

```bash
KRB5CCNAME=ryan.ccache bloodyAD -d checkpoint.htb --host DC01.checkpoint.htb -k add badSuccessor df_dmsa --ou 'OU=DMSAHolder,DC=checkpoint,DC=htb' --impersonate svc_deploy
```

The hash gives a WinRM shell as `svc_deploy`.

## Root — credentials from a VM snapshot

`svc_deploy` can read the `VMBackups` share, which holds a VMware snapshot (`.vmsn` / `.vmem`) — a memory image that contains LSASS, and therefore credentials. `vmkatz` extracts them in place:

```
vmkatz.exe "Windows Server 2019-Snapshot1.vmsn"
# RID 500 Administrator NT:...
```

That's a *local* Administrator hash from a standalone VM, but it's reused by the domain Administrator, so it gives a WinRM shell and `root.txt`.

## How to fix it

- Lock down the AD Recycle Bin and Deleted Objects ACLs; don't grant ordinary users write or reanimate-tombstones rights, and don't restore accounts with known default passwords.
- Don't auto-install `.vsix` packages from a writable share without signature checks.
- After the BadSuccessor patch, still restrict who can create dMSAs and who holds write access over service accounts — BetterSuccessor turns that write into full takeover.
- Never leave VM memory snapshots on a reachable share, and never reuse a local Administrator password for the domain.
