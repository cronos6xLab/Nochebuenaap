# Security Specification — Nochebuena

## 1. Data Invariants
1. **No-Login Architecture**: Users do not create accounts or store PII (no email, phone, address). Trees are addressed via exact `treeId` share links and reclaimed via an offline-hashed 64-char SHA-256 `accessCodeHash`.
2. **Non-Listable Top-Level Collections**: Neither `/trees` nor `/accessCodes` can be listed/scraped. Clients can only `get` a known `treeId` or `codeHash`.
3. **Atomic Tree + Access Code Creation**: Creating an `/accessCodes/{codeHash}` document requires the referenced `/trees/{treeId}` document to exist in the same atomic batch (`existsAfter`).
4. **Master Gate on Subcollection**: Every `/trees/{treeId}/gifts/{giftId}` read, list, create, or delete verifies that the parent `/trees/{treeId}` document exists and that `gift.treeId == treeId`.
5. **Strict Schema & Bounds**: Every string has strict `.size()` bounds (`ownerName <= 60`, `senderName <= 60`, `message <= 400`, IDs `4..64` matching `^[a-zA-Z0-9_-]+$`), enum allowlists for all visual options, and server timestamps (`request.time`) for `createdAt` / `updatedAt`.
6. **Immutable Identity & Metadata**: On `/trees/{treeId}` updates, `id`, `accessCodeHash`, `unlockYear`, and `createdAt` are immutable. Gifts cannot be updated after creation (`allow update: if false`).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field Injection on Tree Create**: Tree payload with extra `"isAdmin": true` -> Denied by `keys().hasOnly(...)`.
2. **Invalid Tree ID Poisoning**: Document ID `"../../evil"` or 200-char string -> Denied by `isValidId(treeId)`.
3. **Unbounded Owner Name**: `ownerName` with 500 characters -> Denied by `ownerName.size() <= 60`.
4. **Invalid Enum Style**: `style: "cyberpunk"` -> Denied by enum allowlist `['ceramic', 'minecraft']`.
5. **Client-Forged Timestamp**: `createdAt` set to a past timestamp instead of `request.time` -> Denied by `createdAt == request.time`.
6. **Immutable AccessCodeHash Tampering**: Updating `accessCodeHash` on an existing tree -> Denied by `affectedKeys().hasOnly(...)` & immutability check.
7. **Collection Scraping (Tree List)**: `getDocs(collection(db, 'trees'))` -> Denied by `allow list: if false`.
8. **Access Code Directory Scraping**: `getDocs(collection(db, 'accessCodes'))` -> Denied by `allow list: if false`.
9. **Orphaned Access Code**: Creating `/accessCodes/{hash}` pointing to a non-existent `treeId` -> Denied by `existsAfter(...)`.
10. **Orphaned Gift Create**: Creating `/trees/nonexistent/gifts/g1` -> Denied by `exists(/databases/$(database)/documents/trees/$(treeId))`.
11. **Oversized Gift Message (DoW)**: `message` with 2,000 characters -> Denied by `message.size() <= 400`.
12. **Gift Mutation Attempt**: Updating a gift's `message` or `senderName` after placement -> Denied by `allow update: if false`.
