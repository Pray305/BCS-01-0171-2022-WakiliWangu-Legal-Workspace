# WakiliWangu Production Database Schema (Firestore)

## Core Collections

### 1. `cases` (Matter Management)
| Field | Type | Description |
| :--- | :--- | :--- |
| `case_no` | string | Unique matter identifier (MAT-TIMESTAMP) |
| `client_id` | string (UID) | Reference to user profile |
| `lawyer_id` | string (UID) | Assigned advocate (or null if unassigned) |
| `status` | string | `OPEN`, `PENDING`, `CLOSED`, `DELETED` |
| `title` | string | Subject of the matter |
| `category` | string | Legal specialty (e.g., Civil, Criminal, Family) |
| `priority` | string | `LOW`, `MEDIUM`, `HIGH`, `URGENT` |
| `parties` | array | Names of involved parties for conflict checks |
| `order_id` | string | Linked intake/service order |
| `createdAt` | timestamp | Server-side creation time |

### 2. `documents` (Immutable Vault Assets)
| Field | Type | Description |
| :--- | :--- | :--- |
| `tracking_no` | string | Public-facing tracking ID (DOC-YYYY-RAND) |
| `status` | string | `SUBMITTED`, `VERIFIED`, `APPROVED`, `RETURNED` |
| `url` | string (CDN) | Path to encrypted blob in Firebase Storage |
| `is_encrypted` | boolean | Always true for AES-GCM secured legal docs |
| `requires_stamp`| boolean | Flag if document needs advocate certification |
| `stamp_serial` | string | Unique LS-serial for certified documents |
| `audit_trail` | array | **Immutable Log**: `[{action, at, by, by_role, note}]` |
| `versions` | array | History: `[{version_no, url, uuid, at, by}]` |

### 3. `users` (Identity & Authority)
| Field | Type | Description |
| :--- | :--- | :--- |
| `role` | string | `CLIENT`, `LAWYER`, `ADMIN` |
| `client_no` | string | Public identifier for clients (WW-BASE36) |
| `full_name` | string | User's legal name |
| `verification_status`| string | `PENDING`, `VERIFIED`, `REJECTED` (Lawyers only) |
| `availability_status`| string | `Available`, `Busy`, `Offline` |
| `signature_url`| string (CDN) | Authorized digital signature asset |
| `stamp_url` | string (CDN) | Official advocate seal asset |
| `status` | string | `ACTIVE`, `PENDING`, `DELETED` |

### 4. `orders` & `payments` (Financials)
| Collection | Field | Type | Description |
| :--- | :--- | :--- | :--- |
| `orders` | `status` | string | `PENDING`, `PAID`, `CANCELLED` |
| `orders` | `items` | array | List of services billed: `[{name, price, qty}]` |
| `payments` | `provider` | string | `M-PESA`, `AIRTEL_MONEY`, `TIGO_PESA`, `HALOPESA` |
| `payments` | `status` | string | `PAID`, `PENDING` |

### 5. `messages` (Secure Communication)
| Field | Type | Description |
| :--- | :--- | :--- |
| `case_id` | string | Links message to a specific matter |
| `sender_id` | string | UID of the sender |
| `content` | string | Message body (Supports encrypted transport) |
| `createdAt` | timestamp | Message sequence |
| `is_read` | boolean | For notification management |

### 6. `calendar` (Legal Deadlines)
| Field | Type | Description |
| :--- | :--- | :--- |
| `title` | string | Event description |
| `start`/`end` | iso-string | Event timing |
| `client_id` | string | Associated client for filtered views |
| `status` | string | `ACTIVE`, `DELETED` |

### 7. `legal_aid` (Pro-Bono Intake)
| Field | Type | Description |
| :--- | :--- | :--- |
| `status` | string | `PENDING`, `APPROVED`, `REJECTED` |
| `admin_notes` | string | Reviewer feedback |

### 8. `notifications` (Real-time Alerts)
| Field | Type | Description |
| :--- | :--- | :--- |
| `email` | string | Recipient identifier |
| `status` | string | `UNREAD`, `READ` |
| `type` | string | `CASE_UPDATE`, `PAYMENT_RECEIVED`, `DOC_STAMPED` |

### 9. `audit_logs` (System-Wide Transparency)
| Field | Type | Description |
| :--- | :--- | :--- |
| `action` | string | High-level event (e.g., CASE_CREATED, LOGIN) |
| `details` | map | JSON object containing change deltas |
| `user` | string | Email of the actor |
| `timestamp` | timestamp | Precise server-time execution |

### 10. `research_nodes` (Internal Strategy)
| Field | Type | Description |
| :--- | :--- | :--- |
| `case_id` | string | Reference to parent matter |
| `title` | string | Heading of the research node |
| `content` | string | Detailed legal notes/strategy |
| `tags` | array | Resource categorization (e.g., 'Case Law', 'Tort') |
| `lastUpdatedBy`| string | Email of the last editor |
| `createdAt` | timestamp | Creation time |
| `updatedAt` | timestamp | Last modification time |

### 11. `drafts` (Document Preparation)
| Field | Type | Description |
| :--- | :--- | :--- |
| `case_id` | string | Reference to parent matter |
| `title` | string | Document title (e.g., 'Affidavit of Service') |
| `content` | string | Draft body text |
| `status` | string | `DRAFT`, `REVIEW`, `FINAL` |
| `lastUpdatedBy`| string | Email of the last editor |
| `createdAt` | timestamp | Creation time |
| `updatedAt` | timestamp | Last modification time |

---

## Security Invariants
1. **The 'CLOSED' Matter Constraint**: When `cases/{id}.status == 'CLOSED'`, any `update` request to associated `documents` is rejected by Firestore Rules.
2. **Role-Based Access**: Document write access is restricted to the assigned `lawyer_id` or an `ADMIN`. Clients have read-only access once a document is `VERIFIED`.
3. **Audit Immutability**: The `audit_trail` field in documents can only be appended to via `arrayUnion`, never overwritten.
4. **Self-Escalation & Repair Logic**: Firestore rules block `update` on `users/{uid}` for `role`, `status`, or `verification_status` **ONLY IF** those fields already exist. This allows the `api.me` "Deep Repair" to fill in missing metadata for legacy or malformed accounts while still preventing users from changing their role (e.g., from CLIENT to ADMIN).

---

## Authentication Resilience & Profile Recovery
To handle Firebase Firestore propagation lag and malformed profile states, the system implements the following:

1. **The 5-Attempt Optimized Backoff**: `api.me` retries profile retrieval 5 times with a snappier backoff starting at 200ms (max ~2s total wait) to resolve transient Firestore propagation delays without degrading UX.
2. **Proactive Token Refresh**: On `permission-denied` errors, the system forces an Auth token refresh via `getIdToken(true)` to ensure the security context is updated immediately.
3. **Deep Repair & Auto-Recovery**: If a document is missing or malformed (missing `role`/`status`), `syncSocialProfile` performs a deep repair, merging missing defaults from the Auth JWT into the existing record to prevent terminal "Load Profile Failed" states.
4. **Force Sync (Blind Repair)**: In cases of transient permission failures, a direct `setDoc` with `{merge:true}` is attempted to "kickstart" the profile document, matching the `create` rule invariants and resolving propagation stalls.
