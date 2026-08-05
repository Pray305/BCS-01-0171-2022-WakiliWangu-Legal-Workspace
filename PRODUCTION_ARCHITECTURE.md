# WakiliWangu Production Architecture (Q3 2025 Release)

## 1. Authentication Resilience ("Double-Lock" Logic)
To eliminate race conditions during the Firebase authentication handshake, the system implements a multi-tier resilience strategy:

- **State Sync Protection**: `App.jsx` utilizes `authLoadingRef` (useRef) and `authLoading` (useState). The `onAuthStateChanged` observer is explicitly blocked if a manual login process is mid-flight. This prevents the observer from triggering a "logged out" state before the profile resolution completes.
- **Hardened Profile Resolution**: `api.me()` implements an exponential backoff retry mechanism (6 attempts, up to 3s delay). It handles Firestore propagation lag where a newly created Auth user might not yet have a corresponding document.
- **Deep Repair Protocol**: 
    - **Proactive Refresh**: On `permission-denied` or `unavailable` errors, the system triggers `auth.currentUser.getIdToken(true)` to refresh security claims.
    - **Reconstruction**: `syncSocialProfile` is triggered if a document is missing or malformed (missing `role` or `status`). It reconstructs the document from the Auth JWT.
    - **Blind-Repair**: In terminal failure states (especially permission denied during initial propagation), `api.me` performs a "blind-write" via `setDoc(docRef, defaults, { merge: true })` to force-initialize the user document, allowing the security rules to then grant read access.

## 2. UI Error Management & Navigation
- **Sticky Error Cleanup**: The application implements aggressive error cleanup when navigating to public routes (Landing, Login, Register). This prevents transient "Profile Load" errors from appearing as distracting toasts to guest users or during the logout flow.
- **Auth Observer Suppression**: The global Auth observer is configured to silence errors during profile failures if the user is on a public path, ensuring a seamless experience for non-authenticated visitors.

## 3. Data Integrity & Security Invariants
The system enforces strict invariants via `firestore.rules` and `api.js`:

- **Matter Lock (Closed-Case Constraint)**: Documents associated with a case where `status == 'CLOSED'` are immutable. Any `update` request to these documents is rejected at the database level.
- **Append-Only Audit Trails**: Document `audit_trail` fields utilize `FieldValue.arrayUnion`. Firestore rules enforce that the `audit_trail` can only grow in size and must contain all previous entries, preventing history tampering.
- **Role-Based Access (RBAC)**:
    - **Clients**: Read access to their own cases/documents; write access only to `PENDING` document submissions.
    - **Lawyers**: Read/Write access to assigned cases; ability to "stamp" and verify documents.
    - **Admins**: Full system oversight, including lawyer verification and password reset approvals.
- **Self-Escalation Prevention**: Rules block users from modifying their own `role`, `status`, or `verification_status` to prevent privilege escalation.

## 4. Cryptographic Layer (AES-GCM V2)
All sensitive legal documents are encrypted client-side before transmission to Firebase Storage.

- **Algorithm**: AES-GCM with 256-bit keys.
- **Key Derivation**: PBKDF2 with 10,000 iterations and a unique salt (`wakili-secure-salt-v1`).
- **Header**: Encrypted files are prefixed with the `WAKILI02` (MAGIC_V2) header to distinguish them from legacy or unencrypted assets.
- **Chunking**: Files are processed in 4MB chunks to maintain UI responsiveness and prevent memory overflows on mobile devices.

## 5. Network & Storage Resilience
- **Hybrid Upload Path**: Small files (<2MB) use the fast `uploadBytes` path. Larger files utilize `uploadBytesResumable`.
- **Stall Detection**: Resumable uploads include a 3-second "Start Timeout". If a transfer stalls at 0% (common on flaky mobile networks), the system automatically cancels the task and falls back to a direct binary upload to maximize success rates.

## 6. Financial & Audit Transparency
- **Financial Integrity**: Payment statuses are synced between `orders` and `payments` collections. A successful mobile payment (`PAID` status) automatically triggers a status update on the linked `order`.
- **System Audit Logs**: The `audit_logs` collection captures high-level system events (Logins, Case Creation, Deletions) with sanitized JSON payloads to ensure a transparent history of administrative actions.

## 7. Deployment Strategy (Manual Path)
Given environment constraints, the following steps are required for manual deployment:
1. **Firestore Rules**: Copy contents of `firestore.rules` directly into the Firebase Console -> Firestore -> Rules tab.
2. **Storage Rules**: Copy `storage.rules` to the Firebase Storage -> Rules tab.
3. **CORS Configuration**: Apply `cors.json` via Google Cloud Console or gsutil to the storage bucket to allow browser-based encryption/decryption.
4. **Environment Variables**: Ensure all keys in `src/lib/firebase.js` match the Production project settings.
