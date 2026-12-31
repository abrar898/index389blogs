# Principal — HackTheBox Writeup

**Platform:** Hack The Box · **OS:** Linux · **Difficulty:** Medium · Retired 12 Mar 2026

> Written from public sources after the machine retired — I did not record my own run of this box. Credit to [0xdf's Principal walkthrough](https://0xdf.gitlab.io/2026/03/30/htb-principal.html) for the research this write-up is based on. Flags are left out, per Hack The Box's rules. Replace example IPs and the listener address with your own.

---

## Summary

Principal runs a Java web app that uses pac4j for JWT auth. CVE-2026-29000 lets me forge an encrypted JWT (JWE) using only the server's public RSA key, bypassing inner-signature verification to log in as admin. The admin settings leak an `encryptionKey` string; sprayed over SSH it is reused for `svc-deploy`. For root, `svc-deploy` can read an SSH certificate-authority private key, so I sign a certificate for the `root` principal and SSH in.

| Stage | Technique |
|---|---|
| Access | pac4j JWE forge with public key (CVE-2026-29000) → admin |
| Foothold | Leaked `encryptionKey` sprayed over SSH → `svc-deploy` |
| Root | Readable SSH CA key → sign cert for `root` principal |

---

## Recon

```bash
nmap -p- --min-rate 10000 10.129.x.x
```

SSH (22) and a Jetty/Java web app on 8080 that redirects to `/login`. The response header shows `X-Powered-By: pac4j-jwt/6.0.3`, and `/api/auth/jwks` exposes the server's RSA **public** key.

## Access — pac4j JWE forgery (CVE-2026-29000)

CVE-2026-29000: `JwtAuthenticator` in vulnerable pac4j-jwt accepts a JWE-wrapped *PlainJWT* (no inner signature). When the inner token has no signature, `toSignedJWT()` returns null and the verification step is skipped — so anyone with the server's public key can forge an encrypted token with any subject and role.

Fetch the public key from `/api/auth/jwks`, build an unsigned inner JWT with admin claims, and encrypt it to the server's key (`RSA-OAEP-256` / `A256GCM`) in Python:

```python
token = jwe.JWE(inner_unsigned_jwt,
    protected=json.dumps({"alg":"RSA-OAEP-256","enc":"A256GCM"}))
token.add_recipient(rsa_pub_from_jwks)
forged = token.serialize(compact=True)
```

Use the forged token as the session cookie to reach the admin dashboard.

## Foothold — leaked key sprayed over SSH

The admin **Settings** page shows an `encryptionKey` that looks like a human passphrase. Collect the dashboard usernames and spray that value over SSH with hydra:

```bash
hydra -L users.txt -p 'D3pl0y_$$H_Now42!' ssh://10.129.x.x
```

It matches `svc-deploy`. SSH in for `user.txt`.

## Root — SSH certificate authority

`/opt/principal/ssh` is group-readable by `deployers` (which `svc-deploy` is in) and holds the SSH **CA keypair** (`ca`, `ca.pub`). `sshd` trusts it:

```
TrustedUserCAKeys /opt/principal/ssh/ca.pub
PermitRootLogin prohibit-password
```

With no `AuthorizedPrincipalsFile`, certificate principals map directly to usernames, and `prohibit-password` still allows certificate auth. So sign a cert for the `root` principal with the CA key:

```bash
ssh-keygen -t ed25519 -f root-ssh -N ''
ssh-keygen -s ca -I me -n root root-ssh.pub
ssh -i root-ssh -o CertificateFile=root-ssh-cert.pub root@10.129.x.x
```

Read `root.txt`.

## How to fix it

- Upgrade pac4j-jwt past the CVE-2026-29000 fix and reject JWEs that wrap an unsigned PlainJWT.
- Don't display secret keys in a web UI, and never reuse an app secret as a shell password.
- Keep SSH CA private keys readable only by root; anyone who can read the CA key can mint a certificate for any principal, root included.
