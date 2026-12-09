# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants
1. Default-deny catch-all at root blocks all unlisted collections and subcollections (`read, write: if false`).
2. Only document `cms/publishedCopy` is publicly readable via single-document `get`; `list` queries on `cms` are denied to prevent scraping.
3. Creating, updating, or deleting `cms/publishedCopy` requires:
   - Authenticated Google user (`request.auth != null`)
   - Verified email (`request.auth.token.email_verified == true`)
   - Exact studio writer email (`request.auth.token.email == 'rmcowen@gmail.com'`)
4. Zero PII (`email`, phone, address) is stored inside `cms/publishedCopy`—only `updatedByUid`, `editorTag`, `revision`, `updatedAt`, and `overrides`.
5. Strict key allowlist (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update) blocks shadow fields, client-forged timestamps (`updatedAt == request.time`), UID spoofing (`updatedByUid == request.auth.uid`), and non-monotonic revisions (`revision == existing().revision + 1`).

## 2. Dirty Dozen Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated write to `cms/publishedCopy`.
2. Signed-in user with a different verified email (`other@gmail.com`) attempting `set` on `cms/publishedCopy`.
3. Spoofed token with `email: 'rmcowen@gmail.com'` but `email_verified: false`.
4. Authorized writer attempting to write a shadow doc ID (`cms/otherDoc`) or oversized doc ID (`>128` chars / invalid chars).
5. `list` collection query across `cms` (denied — single-doc `get` only).
6. Shadow field injection (`{ ...valid, isAdmin: true }`) on `cms/publishedCopy`.
7. Missing required key (`overrides` omitted) on `create`.
8. Forged `updatedByUid` not equal to `request.auth.uid`.
9. Client-supplied fake `updatedAt` timestamp instead of server `request.time`.
10. Invalid `overrides` type (e.g., string JSON blob instead of native Firestore `map`) or oversized `overrides` section map (`> 40`).
11. Non-incrementing or stale `revision` on `update` (`revision != existing().revision + 1`).
12. Oversized or malformed `editorTag` (`> 32` chars or containing disallowed characters).
