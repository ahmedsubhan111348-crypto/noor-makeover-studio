# Noor Makeover Studio — Security Specification (Phase 0)

## 1. Data Invariants (Mandatory Zero-Trust Authentication)
1. **Default-Deny Catch-All**: Any path outside `/users`, `/services`, `/gallery`, `/testimonials`, `/settings/salon`, `/inquiries`, and `/admins` is denied (`allow read, write: if false`).
2. **Mandatory Verified Authentication Gate**: **Zero** unauthenticated or unverified (`email_verified != true`) reads or writes are permitted on ANY collection. Every Firestore rule requires `request.auth != null && request.auth.token.email_verified == true`.
3. **Separate Admin RBAC (Zero Self-Escalation)**: Normal user profiles in `/users/{uid}` strictly enforce `role == 'customer'` on both create and update. Admin privileges live exclusively in the separate `/admins/{uid}` registry (writable ONLY by the verified bootstrap owner `ahmedsubhan111348@gmail.com`) or the verified bootstrap owner email claim.
4. **User Profile PII Isolation (`/users/{uid}`)**: Users may only `get`, `create`, `update`, or `delete` their own `/users/$(request.auth.uid)` document. No user can read another customer's profile or `list` `/users` (only `isBootstrapAdmin()` may list). `uid`, `email`, `role`, and `createdAt` are strictly immutable after creation.
5. **Catalog Scoping for Verified Members**: Verified authenticated members may only read active `services` (`isActive == true`), published `gallery` items (`isPublished == true`), published `testimonials` (`isPublished == true`), and the single `/settings/salon` document. Writes are strictly admin-only.
6. **Inquiry Ownership & PII Isolation (`/inquiries/{inquiryId}`)**: Verified members can create inquiries ONLY with `incoming().userId == request.auth.uid` and `status == 'new'`. Members may only `get` or `list` inquiries where `resource.data.userId == request.auth.uid`. Only verified admins can read all inquiries, update `status`/`notes`, or delete inquiries.
7. **Immutable Audit Fields & Server Timestamps**: `createdAt` must equal `request.time` on create and remain immutable on update. `updatedAt` must equal `request.time` on every write.
8. **Strict Schema & Size Guards**: Every string enforces `.size()`, every ID enforces `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, `1..128`), every create checks `hasAll` + `hasOnly`, and every update wraps `isValid[Entity](incoming())` + `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen+" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)
1. **Unauthenticated Catalog Scrape**: Unauthenticated `list /services` with `where('isActive', '==', true)` -> blocked by `isVerifiedUser()`.
2. **Unauthenticated Settings Read**: Unauthenticated `get /settings/salon` -> blocked by `isVerifiedUser()`.
3. **Unverified Email Bypass**: Signed-in user with `email_verified: false` attempting `list /gallery` or `create /inquiries/inq1` -> blocked by `isVerifiedUser()`.
4. **Customer Self-Admin Escalation on Profile Create**: Customer creating `/users/<ownUid>` with `{ role: "admin" }` -> blocked by `incoming().role == 'customer'`.
5. **Customer Role Escalation on Profile Update**: Customer updating `/users/<ownUid>` changing `role` from `"customer"` to `"admin"` -> blocked by `affectedKeys().hasOnly(...)` and `incoming().role == 'customer'`.
6. **Cross-User Profile PII Read**: Customer A executing `get /users/<customerBUid>` -> blocked by `request.auth.uid == uid || isAdmin()`.
7. **Self-Assigned `/admins` Escalation**: Normal user executing `create /admins/<ownUid>` with `{ role: "admin" }` -> blocked by `isBootstrapAdmin()`.
8. **Inquiry Identity Spoofing**: Customer A creating `/inquiries/inq2` with `userId: "<customerBUid>"` -> blocked by `incoming().userId == request.auth.uid`.
9. **Cross-User Inquiry Scrape**: Customer A executing `list /inquiries` without `where('userId', '==', customerAUid)` -> blocked by `existing().userId == request.auth.uid`.
10. **Shadow Field Injection on Profile/Service**: Adding `{ "isSuperAdmin": true }` to `/users/<ownUid>` or `/services/svc1` -> blocked by `hasOnly`.
11. **Unverified Admin Email Spoof**: Token `{ email: "ahmedsubhan111348@gmail.com", email_verified: false }` attempting `update /settings/salon` -> blocked by `email_verified == true`.
12. **Oversized ID Poisoning**: `create /services/<200-char-id>` -> blocked by `isValidId`.
13. **Backdated Timestamp Forgery**: Creating `/inquiries/inq3` or `/users/<uid>` with client-supplied `createdAt != request.time` -> blocked by temporal integrity check.
14. **Inquiry Status Shortcutting**: Customer creating `/inquiries/inq4` with `{ status: "confirmed" }` -> blocked by `incoming().status == 'new'`.
15. **Denial-of-Wallet String Bomb**: Creating `/inquiries/inq5` with 10KB `notes` -> blocked by `notes.size() <= 500`.
