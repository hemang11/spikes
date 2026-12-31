# password-keeper

- **Started:** 2026-11-30
- **Last updated:** 2026-12-17
- **Status:** active (research phase)

## Idea

A personal password and secret keeper that the owner actually trusts, because
they built it and can see exactly where and how data is stored.

- Synced through the cloud, but the cloud never sees plaintext (and ideally
  learns as little metadata as possible).
- Open the app, type what you are looking for in natural language ("netflix
  login", "wifi at mom's place", "bank pin"), get a protected copy-to-clipboard
  action.
- Targets macOS, Windows, Android, iOS, plus a public Cloudflare Pages site that
  explains how storage works.
- Goal is state-of-the-art security, with the AI-agent era (prompt injection,
  screen-reading agents, malicious automation) explicitly in the threat model.
- Scope is not only passwords: notes, TOTP seeds, SSH keys, recovery codes,
  documents and other files.

Why existing habits fail: notes apps are plaintext to the device and usually to
the cloud. Password reuse turns one breach into many. Commercial managers are
better than both, but the user has to trust the vendor's server, code and
operations. Recent research (below) shows that trust is not free.

## Questions this spike answers

1. What went wrong with existing password managers, and what should we copy or
   avoid?
2. What is the threat model?
3. What is the strongest practical cryptographic design for storing and syncing
   secrets and general data?
4. How do we do semantic search without leaking secrets?
5. How do we make copy-to-clipboard safe?
6. What changes because of AI agents and quantum computers?
7. What are the hard trade-offs (mostly recovery and usability)?

---

## 1. Lessons from incumbents

### LastPass breach (2022)

- Attackers stole encrypted vault backups from cloud storage.
- Item URLs and some metadata were **not encrypted**, so attackers could see
  which sites each user had (and pick high-value targets such as crypto
  exchanges).
- Old accounts still used weak PBKDF2 iteration counts, so offline cracking was
  cheap for weak master passwords. Later thefts of cryptocurrency have been
  publicly linked to this breach.

**Lesson:** encrypt *all* metadata, not just the password field. Assume the
ciphertext will leak one day, and make offline cracking infeasible even for a
weak master password. Never let old accounts keep weak parameters.

### ETH Zurich "malicious server" research (Feb 2026, USENIX Security 2026)

- Researchers assumed the password manager's server is fully compromised and
  attacker-controlled, then looked at what a malicious server can do to clients.
- Reported 27 attack techniques: 12 against Bitwarden, 7 LastPass, 6 Dashlane,
  3 1Password. Impact ranged from tampering with a targeted vault up to full
  compromise of an organization's vaults; in most attacks, passwords could be
  recovered. Most attacks needed only normal user actions such as login or sync.
- Root causes (as reported in coverage; read the paper itself before relying on
  specifics): features such as account recovery, sharing and organization key
  handling, plus backwards compatibility with older, weaker formats, let the
  server inject keys, downgrade parameters or swap ciphertexts the client
  trusts.

**Lesson:** "zero-knowledge" is not enough. The client must also treat the
server as an **active attacker**: it must never accept keys, KDF parameters,
device lists or ciphertexts from the server without verifying them against
something the server cannot forge. Every extra feature (sharing, recovery,
legacy formats) is attack surface.

### What incumbents do well (worth copying)

- **1Password two-secret key derivation (2SKD):** the unlock key comes from the
  master password *plus* a random 128-bit Secret Key that lives only on the
  user's devices and in a printed Emergency Kit. A stolen server database is
  useless for cracking even if the master password is weak.
- **Bitwarden / Proton:** open-source clients, public security whitepapers and
  third-party audits. Trust comes from being inspectable.
- **KeePassXC (KDBX4):** local-first, no vendor server at all, Argon2 KDF.
  Proves that "the server is just a dumb blob store" works.
- **Apple Advanced Data Protection / Signal:** hardware-backed keys, device
  approval for new devices, hybrid post-quantum key agreement.

---

## 2. Threat model

Adversaries we design against, roughly in order of likelihood:

| # | Adversary | What they have | Required outcome |
|---|-----------|----------------|------------------|
| A1 | Cloud breach / malicious insider at host | Full copy of server storage and logs | Learns nothing useful; offline cracking infeasible; cannot tell which sites user has |
| A2 | **Malicious or compromised server** (ETH model) | Controls every server response | Cannot inject keys or devices, downgrade crypto, roll back vault, or swap items without the client detecting it |
| A3 | Network attacker | TLS interception, DNS hijack | Same as A2 (TLS is defense in depth, not the security boundary) |
| A4 | Stolen or lost locked device | Physical device, unlimited time | Hardware-bound keys plus rate-limited unlock; cannot extract vault |
| A5 | Clipboard snoopers | Other apps, clipboard history, cloud clipboard sync | Secret lives on clipboard briefly, is marked sensitive and excluded from history and sync |
| A6 | Shoulder surfing / screen capture / screen-reading AI agents | Screenshots, screen recording, accessibility APIs | Secrets hidden by default; app window excluded from capture |
| A7 | Malware with user privileges on an unlocked device | Code running as the user | Cannot be fully prevented. Limit exposure: short unlock windows, per-item user presence for sensitive items, no plaintext on disk, keys in hardware |
| A8 | AI agent / prompt injection | Agent with access to the device, browser or the app | No secrets ever enter an LLM context; no unattended agent access |
| A9 | Supply chain | Malicious dependency, compromised build or update channel | Minimal audited dependencies, reproducible and signed builds, signed updates |
| A10 | "Harvest now, decrypt later" quantum adversary | Recorded ciphertext, future quantum computer | Symmetric 256-bit everywhere; hybrid post-quantum for every public-key operation |
| A11 | The owner themselves | Forgets master password, loses devices | Explicit, tested recovery path that does not create a server backdoor |

Out of scope (state this honestly on the public site): a fully compromised OS
or kernel on an unlocked device, hardware attacks on the secure element by a
nation-state lab, and coercion of the user.

---

## 3. Cryptographic design (recommended)

### 3.1 Principles

1. **Server is a dumb, untrusted blob store.** All encryption, decryption,
   search and conflict resolution happen on the client.
2. **No password ever leaves the device**, not even a hash of it.
3. **Everything is encrypted**, including titles, URLs, tags, timestamps that
   matter, item counts where practical, and item sizes (padding).
4. **Everything is authenticated and signed** so a malicious server is detected,
   not just a curious one.
5. **One modern format, no legacy modes.** Format version is signed; the client
   refuses anything older or weaker than its built-in floor.
6. **Hardware-backed keys** on every platform that has them.
7. **Hybrid post-quantum** for every public-key operation now, not later.
8. **Small, boring, audited crypto.** Use well-known primitives through
   well-reviewed libraries. Never write our own primitives.

### 3.2 Primitives

| Purpose | Choice | Why |
|---------|--------|-----|
| Password-based KDF | **Argon2id** (RFC 9106) | Memory-hard, resists GPU/ASIC cracking. Calibrate to about 1 s on the slowest device. Suggested floor: 256 MiB desktop, 128 MiB mobile, t >= 3. Parameters are stored *signed* and the client enforces a hard minimum. |
| Second secret | **128-bit random Secret Key** (2SKD) | Generated on first device, never sent to the server. Makes server-side cracking infeasible regardless of password strength. |
| Key combine / derive | **HKDF-SHA-256** (or BLAKE3 derive_key) | Standard domain-separated derivation of sub-keys. |
| Symmetric encryption | **XChaCha20-Poly1305** | 192-bit random nonces are safe to generate randomly at scale; fast without AES hardware. AES-256-GCM is acceptable on platforms with hardware AES if nonces are managed carefully. |
| Key commitment | **Add a commitment** (e.g. HMAC or BLAKE3 tag of the key bound into associated data) | Standard AEADs are not key-committing; a malicious server could craft ciphertexts that decrypt under different keys ("invisible salamanders" class). Cheap to fix. |
| Associated data | Item ID, vault ID, schema version, field name | Binds each ciphertext to its place, so the server cannot swap one item or field for another. |
| Public-key encryption (device enrollment, sharing, recovery) | **Hybrid X25519 + ML-KEM-768** (X-Wing style) inside HPKE (RFC 9180) | Secure if *either* the classical or the post-quantum part holds. X-Wing is still an Internet-Draft (draft -11, Sep 2026), so treat it as a construction to follow, not a standard. |
| Signatures | **Hybrid Ed25519 + ML-DSA-65** | Signs vault manifests and device lists. ML-DSA is FIPS 204. |
| Large data / files | Chunked streaming AEAD (libsodium `secretstream` or STREAM construction, as in `age`) | Encrypt big files in chunks with per-chunk authentication and truncation detection. |
| Random | OS CSPRNG only | `getrandom` / SecRandomCopyBytes / BCryptGenRandom. |

### 3.3 Key hierarchy (envelope encryption)

```
Master Password ─┐
                 ├─ Argon2id + HKDF ──> Account Unlock Key (AUK)  [never stored, never sent]
Secret Key ──────┘                              │
                                                ▼ decrypts
                                   Account Key Bundle
                          (hybrid X25519+ML-KEM keypair,
                           hybrid Ed25519+ML-DSA signing keypair)
                                                │
                                                ▼ unwraps
                                  Vault Key(s)  (random 256-bit)
                                                │
                                                ▼ unwraps
                                  Item Key (random 256-bit, one per item)
                                                │
                                                ▼ encrypts
                              Item payload (all fields, incl. title/URL)
```

Why per-item keys: an item can be re-encrypted, shared or deleted without
touching everything else, and a bug that leaks one key leaks one item.

Rotation: changing the master password re-wraps only the account key bundle.
Rotating the vault key re-wraps item keys (cheap). Full re-encryption is a
rare, explicit operation.

### 3.4 Device keys and quick unlock (hardware-backed)

Typing a long master password every time is what pushes people to weak
habits, so daily unlock should use biometrics backed by hardware:

- On first unlock on a device, generate a **device key** inside the secure
  hardware and use it to wrap a local copy of the account key bundle.
- Daily unlock = biometric/PIN prompt that lets the secure hardware unwrap it.
  The master password is needed only for new devices and periodic re-checks
  (for example every 14 days, like 1Password and iOS do).

| Platform | Hardware | API notes |
|----------|----------|-----------|
| iOS / macOS (Apple silicon, T2) | Secure Enclave | Keychain + `kSecAccessControlBiometryCurrentSet` (key invalidated if biometrics change). iOS/macOS 26 CryptoKit adds ML-KEM-768/1024 and ML-DSA, and Apple's sample code shows ML-KEM keys stored in the Secure Enclave (verify exact types in Xcode). |
| Android | StrongBox (dedicated secure chip) where present, else TEE | Android Keystore with `setIsStrongBoxBacked`, `setUserAuthenticationRequired`, `setInvalidatedByBiometricEnrollment`, and key attestation to verify it is really hardware. |
| Windows | TPM 2.0 | Windows Hello / CNG Platform Crypto Provider. |
| Any | Hardware security key (YubiKey etc.) | Optional extra factor via FIDO2 `hmac-secret` / WebAuthn PRF. PRF support improved a lot in 2026 but is still uneven and sometimes device-bound, so treat it as an optional add-on, never the only key. |

Practical gotcha: iOS AutoFill extensions run with tight memory limits, which
has broken heavy Argon2 settings in other password managers. The extension
should unlock through the hardware-wrapped key, not by re-running Argon2.

### 3.5 Defending against a malicious server (the ETH lesson)

- **Signed device list.** Each account has a list of enrolled device public
  keys, signed by the account signing key. A new device is added only after an
  existing device approves it (QR code scan or short authentication string
  shown on both screens). The server cannot add a device.
- **Signed, hash-chained vault manifest.** Every change produces a new manifest
  version (monotonic counter, hash of previous manifest, list of item IDs plus
  ciphertext hashes) signed by the device that made it. Clients reject unsigned
  changes, version rollbacks and missing items.
- **Client-side floors.** KDF parameters, algorithms and format version are
  signed and checked against minimums compiled into the client. The server
  cannot downgrade.
- **No server-held recovery keys.** Any recovery mechanism is client-side (see
  section 7).
- **Server auth is device-key auth.** The server authenticates a device by a
  signed challenge from its enrolled device key. No password, no password
  verifier on the server. (If a password-based login is ever needed, use
  OPAQUE, RFC 9807, never send the password or a hash.)
- **Metadata minimization.** Random item IDs, ciphertext padded to size
  buckets, no plaintext timestamps except what sync needs.

### 3.6 Storing general data (not just passwords)

Same envelope design, different payload types:

- Structured items (logins, cards, identities, Wi-Fi, TOTP seeds, recovery
  codes, SSH keys, passkeys): small encrypted JSON/CBOR records.
- Notes: encrypted records, padded.
- Files and documents: chunked streaming AEAD, each file with its own key,
  stored as opaque blobs in object storage. Filenames and MIME types live
  inside the encrypted item record, not on the blob.
- Large data is fetched lazily so a phone does not have to download
  everything.

---

## 4. Semantic search without leaking secrets

- **Never send queries or vault contents to a cloud model.** Search runs fully
  on-device.
- Index only **non-secret fields**: title, URL/domain, tags, username, folder,
  user-written description. Never embed the password, TOTP seed or secret
  notes.
- Use a small on-device embedding model (a MiniLM-class sentence model, or
  platform-native embeddings such as Apple's NaturalLanguage framework).
  Combine with plain fuzzy/lexical matching and domain matching; for a few
  hundred items, lexical plus fuzzy search will handle most queries and the
  embedding helps with phrasing like "where I pay electricity".
- **Embeddings are sensitive.** Embedding-inversion attacks can recover text
  from vectors, so the index is encrypted at rest with a vault-derived key and
  only lives decrypted in memory while unlocked.
- Prefer **rebuilding the index locally on each device** over syncing it.
  Less to protect, nothing extra on the server.
- The model file itself is a supply-chain item: pin it by hash and ship it
  inside the signed app bundle.

## 5. Copy-to-clipboard safely

Best option: avoid the clipboard where possible by using each OS's autofill
provider (iOS Credential Provider extension, Android Autofill Service /
Credential Manager, macOS AutoFill extension). Keep copy as the fallback the
user asked for, hardened:

| Platform | Hardening |
|----------|-----------|
| macOS | Add `org.nspasteboard.ConcealedType` and `org.nspasteboard.TransientType` markers (clipboard managers honor these). |
| iOS | `UIPasteboard` with `localOnly: true` (no Universal Clipboard to other devices) and an `expirationDate`. |
| Android 13+ | `ClipDescription.EXTRA_IS_SENSITIVE` (hides preview in the clipboard overlay); clear after timeout. |
| Windows | Set `ExcludeClipboardContentFromMonitorProcessing`, and `CanIncludeInClipboardHistory` / `CanUploadToCloudClipboard` = 0 so it skips clipboard history and cloud sync. |
| All | Auto-clear after 30 to 90 s, and only if the clipboard still holds our value (check change count or hash so we do not wipe something the user copied later). Optional per-item "require biometric to copy" for high-value items. |

## 6. AI agents and other new-era concerns

- **No secret ever goes into an LLM context window.** The app contains no
  cloud AI features that see vault data.
- **No unattended agent access.** If agent access is ever added (for example a
  local MCP-style bridge), every request must be approved on-device by the
  human with biometrics, scoped to one item and one use, and the secret should
  be injected directly into the target (autofill, environment variable for one
  process) rather than returned to the agent.
- **Treat vault content as untrusted input.** Notes and item fields can carry
  prompt-injection text; never render them anywhere an agent will interpret
  them as instructions.
- **Screen capture exclusion.** Android `FLAG_SECURE`; Windows
  `SetWindowDisplayAffinity(WDA_EXCLUDEFROMCAPTURE)`; macOS
  `NSWindow.sharingType = .none`; iOS secure-text-field techniques and blur on
  app switch. This also hides secrets from screenshot-driven "computer use"
  agents.
- **Accessibility:** mark revealed secret fields so they are not exposed in
  plaintext through accessibility trees by default.

## 7. Recovery: the hardest trade-off

True end-to-end encryption means **nobody, including us, can recover a vault
if the user loses every key**. Options, which can be combined:

1. **Emergency Kit** (printed or offline): Secret Key + QR code, master password
   written by hand. Simple, proven (1Password model).
2. **Any enrolled device** can recover: an unlocked device can reset the master
   password. Covers "I forgot my password" if the user still has their phone.
3. **Hardware security key** registered as a recovery factor (FIDO2
   `hmac-secret`), stored in a drawer.
4. **Shamir secret sharing (k-of-n)** of a recovery key across trusted people
   or places (for example 2 of 3: spouse, parent, safe deposit box). Strong but
   more complex to build and explain.

Recommendation: 1 + 2 at launch, 3 soon after, 4 only if needed. Explicitly no
server-side recovery.

## 8. Implementation-level security

- **One shared Rust core** for vault format, crypto, sync logic and search
  index, exposed to native apps through bindings (e.g. UniFFI). One
  implementation to audit instead of four.
- **Native shells** (SwiftUI, Kotlin/Compose, WinUI or similar) for UI and for
  direct access to Secure Enclave / Keystore / TPM and autofill extensions.
  Cross-platform UI frameworks are possible but make hardware-key and autofill
  integration harder. Decide in the design phase.
- **Crypto libraries:** prefer well-reviewed libraries such as libsodium,
  aws-lc-rs (has ML-KEM and FIPS-validated modules) or RustCrypto crates, and
  platform crypto for hardware keys. Check audit status of each post-quantum
  crate before choosing; this field moves fast.
- **Memory hygiene:** keep secrets in Rust types that zero on drop (`zeroize`,
  `secrecy`), lock pages where the OS allows, minimize copies into Swift /
  Kotlin / C# strings (those cannot be reliably zeroed).
- **Supply chain:** minimal dependencies, `cargo-vet` / `cargo-deny`, pinned
  lockfiles, SBOM, reproducible builds, signed releases, signed update channel.
- **Open source the client** and the vault format spec. That is the honest
  answer to "why should I trust where you keep my passwords?" and it is what the
  Cloudflare page should point to.
- **Third-party audit** before telling anyone else to rely on it.

## 9. Cloud sync on Cloudflare

Server stores only ciphertext, signed manifests and device public keys.

- **Workers** for the API (device-key authenticated).
- **Durable Objects** (one per account) to serialize writes and enforce
  manifest version ordering; their built-in storage can hold the manifest.
- **R2** for encrypted blobs (items and file chunks).
- **D1** only if relational queries are needed (likely not).
- **Cloudflare Pages** for the public explainer site.
- Conflict resolution happens on the client: per-item last-writer-wins with
  version vectors, with conflicts kept as copies rather than silently dropped.
- No admin panel that can read anything, because there is nothing readable.
- Optional later: export / backup to user-chosen storage (local file, iCloud
  Drive, Google Drive) in the same encrypted format.

Note: even with a perfect design, Cloudflare still sees IP addresses, request
timing and blob sizes. Padding reduces size leakage; the rest should be stated
openly on the public site.

---

## Summary of recommended direction

1. Local-first, end-to-end encrypted vault; server is an untrusted blob store on
   Cloudflare (Workers + Durable Objects + R2).
2. Master password + 128-bit Secret Key, Argon2id, HKDF, per-item keys,
   XChaCha20-Poly1305 with key commitment and bound associated data.
3. Hybrid post-quantum public-key crypto (X25519 + ML-KEM-768, Ed25519 +
   ML-DSA-65) for devices, signatures and any sharing.
4. Signed device list and signed hash-chained manifests so a malicious server
   is detected (designed against the ETH 2026 findings).
5. Hardware-backed quick unlock on every platform; master password only for
   new devices and periodic re-checks.
6. On-device semantic search over non-secret fields only, encrypted index.
7. Autofill first, hardened clipboard second.
8. No AI or agent access to secrets; screen-capture exclusion.
9. Shared audited Rust core, native shells, open source, reproducible builds.
10. Client-side recovery only (Emergency Kit + device recovery, hardware key
    later).

Feature cuts that make it *more* secure: no sharing, no organizations, no
browser extension, no web vault in v1. Every one of these was a source of
attacks in the ETH research (sharing, org keys) or is a big attack surface
(browser extensions, web vault serving JavaScript from the server).

## Open questions (for the owner)

1. Personal only, or eventually for family / other users? Sharing and multi-user
   change the design a lot.
2. Is "lose Emergency Kit + all devices + forget password = data gone forever"
   acceptable?
3. Open source from day one?
4. Is a browser extension or web vault needed, or are native apps + OS
   autofill enough?
5. Which platform first? (Recommendation: macOS + iOS first, since Secure
   Enclave and CryptoKit post-quantum support are the most mature.)
6. How much data beyond passwords? Large files change sync and storage cost.

## Sources

- ETH Zurich malicious-server research coverage:
  [Help Net Security](https://www.helpnetsecurity.com/2026/02/17/password-managers-weaknesses-vault-attacks/),
  [iTnews](https://www.itnews.com.au/news/researchers-find-critical-vulnerabilities-in-cloud-based-password-managers-623661),
  [1Password response](https://1password.com/blog/eth-zurich-zero-knowledge-malicious-server-review)
- [RFC 9807: OPAQUE](https://www.rfc-editor.org/info/rfc9807) (Informational, July 2025)
- [X-Wing KEM draft](https://datatracker.ietf.org/doc/draft-connolly-cfrg-xwing-kem/) (Internet-Draft -11, Sep 2026)
- [Apple: quantum-secure cryptography on Apple devices](https://support.apple.com/guide/security/secc7c82e533/web),
  [CryptoKit quantum-secure workflows](https://developer.apple.com/tutorials/data/documentation/cryptokit/enhancing-your-app-s-privacy-and-security-with-quantum-secure-workflows.md)
- WebAuthn PRF status (vendor/community sources, verify per platform):
  [Corbado PRF overview](https://www.corbado.com/blog/passkeys-prf-webauthn),
  [Chromium intent to ship](https://groups.google.com/a/chromium.org/g/blink-dev/c/iTNOgLwD2bI),
  [caution on PRF for data keys](https://lilting.ch/en/articles/passkeys-prf-extension-encryption-risk)
- [1Password post-quantum TLS](https://1password.com/blog/post-quantum-cryptography)
- RFC 9106 (Argon2), RFC 9180 (HPKE), FIPS 203 (ML-KEM), FIPS 204 (ML-DSA)
  (from background knowledge, not re-fetched in this session)
- LastPass 2022 breach details and 1Password 2SKD design: from background
  knowledge; re-check against LastPass incident notices and the 1Password
  security whitepaper before quoting externally.
