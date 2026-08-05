# WakiliWangu SDLC Logbook

## Project Overview
WakiliWangu is a secure legal workspace designed for document verification, cryptographic integrity, and comprehensive matter lifecycle management.

## June 2026 Milestones
- [ ] **Quantum-Resistant Layering**: Research and implement post-quantum cryptographic (PQC) algorithms for document signing.
- [ ] **Decentralized Audit Trail**: Transition Firestore-based audit logs to a private blockchain or distributed ledger for immutable record-keeping.
- [ ] **Automated Compliance Engine**: AI-driven verification of document templates against current regional legal standards.
- [ ] **Zero-Knowledge Evidence Vault**: Implementation of ZK-proofs for evidence verification without revealing underlying sensitive data.

## Cryptographic Implementation Details

### Encryption Protocol (v2)
- **Algorithm**: AES-GCM (Advanced Encryption Standard - Galois/Counter Mode).
- **Key Derivation**: PBKDF2 (Password-Based Key Derivation Function 2).
  - **Iterations**: 10,000.
  - **Hash**: SHA-256.
  - **Salt**: `wakili-secure-salt-v1`.
- **Chunking Strategy**: Files are processed in 4MB chunks to maintain memory efficiency for large legal documents.
- **Magic Header**: `WAKILI02` (UTF-8 encoded).
- **Initialization Vector (IV)**: 12-byte random IV per chunk.

### Document Verification Workflow
1. **Submission**: Client/Lawyer uploads a document.
2. **Encryption**: Document is encrypted client-side using a case-specific or client-specific secret.
3. **Stamping**: Authorized lawyers apply a digital stamp via `pdf-gen.js`.
   - Generates a unique `DOC-YYYY-...` tracking number.
   - Embeds a QR code linking to `https://wakiliwangu.legal/verify/{SERIAL}`.
   - Overlays a digital auth timestamp and serial number.
4. **Verification**: Public verification route `src/components/PublicVerification.jsx` allows third parties to validate the document's authenticity against the Firestore record.

## Implementation Timeline

### Phase 1: Foundation (Completed)
- Integrated Firebase Auth and Firestore.
- Implemented AES-GCM chunked encryption/decryption.
- Developed the 15-module Matter Workspace.

### Phase 2: Integrity & Trust (In Progress)
- Document signing and stamping workflow finalized.
- Public verification portal launched.
- QR code embedding for physical-to-digital bridge.

### Phase 3: Advanced Security (Target: Q3 2025 - Q2 2026)
- Transitioning to full E2EE for all communication modules.
- Implementing biometric-linked signing.
- Preparing for June 2026 PQC milestones.

---
*Last Updated: May 2025*
*Status: Finalizing Q3 2025 Release*

## May 2025 Audit & Hardening
- **Race Condition Patch**: Verified `authLoadingRef` in `App.jsx` prevents auth observer from interrupting `handleLogin` state.
- **Backoff Hardening**: Validated 6-attempt exponential backoff in `api.me` for reliable profile resolution.
- **Security Invariants**: Confirmed Firestore rules for "CLOSED" case document locking and append-only audit trails.
- **Encryption V2**: Synchronized AES-GCM chunking (4MB) with `WAKILI02` magic header across all upload paths.
- **Brand Consistency**: Developed a custom VBA-based presentation framework to ensure the BCS III defense slides mirror the app's "Classic Dark & Mint" UI/UX.

## Late May 2025 Updates
- **Calendar Synchronization Hardening**: Switched from `client_id` specific queries to a `participants` array-contains query in `CalendarDashboard.jsx`. This ensures both lawyers and clients have shared visibility of scheduled events.
- **Appointment State Machine**: Finalized the (PENDING -> CONFIRMED -> COMPLETED) lifecycle. Confirmation now triggers automatic creation of `calendar_events` and bidirectional notifications.
- **UX Redirection Logic**: Updated `ConsultationPage.jsx` to navigate clients directly to the Appointments dashboard upon successful submission, providing immediate feedback on the "PENDING" status.
- **Consultation UI Enhancements**:
  - Implemented dark-mode compliant dropdowns (`#1a1a1a`) for "Area of Law" and "Meeting Type" to ensure cross-browser text visibility.
  - Expanded "Meeting Type" to include WhatsApp and Google Meet.
  - Integrated a pre-submission document preview list allowing users to audit and remove attachments before finalize.
- **Permission-Safe Deletion**: Introduced "Soft-Hide" logic in dashboards to allow users to clear their view of unwanted records without triggering Firebase permission errors on hard-delete attempts.
- **Resilient Case Creation**: Wrapped secondary operations (billing, messaging, auditing) in `try-catch` blocks within `handleCreateCase`. This ensures the core navigation to "Appointments" succeeds even if peripheral Firestore permission errors occur during order or message creation.

## Appointment State Machine (Technical Specification)
The system manages a bidirectional appointment lifecycle to ensure synchronization between lawyers and clients:

### 1. States & Transitions
- **PENDING**: Initial state when a client requests a consultation via `ConsultationPage.jsx`.
- **CONFIRMED**: Transitioned by the Lawyer (manual approval) or Client (accepting a reschedule). Triggers `api.createCalendarEvent`.
- **RESCHEDULED**: Transitioned by either party suggesting a new time. Stores `rescheduled_by` and `reschedule_reason`.
- **COMPLETED**: Transitioned by the Lawyer after the session. Requires `summary_notes` and marks the calendar event as finalized.
- **CANCELLED/DECLINED**: Terminal states for rejected requests.

### 2. Synchronization Invariants
- **Calendar Linking**: Every `CONFIRMED` appointment must have a corresponding `calendar_events` record with `participants: [lawyer_id, client_id]`.
- **Permission Handling**: All status updates are performed via `api.js` which manages both the `appointments` collection and the `calendar_events` side-effects.
- **Audit Logging**: Every state change is recorded in the global `audit_logs` to maintain a chain of custody for legal compliance.

## June 2025 Persistence & Stability Update
- **Local Persistence for Soft-Hide**: Integrated `localStorage` synchronization for `hiddenAppointmentIds` and `hiddenCaseIds`. This ensures that items hidden by the user (to avoid permission-restricted hard deletes) remain hidden across sessions and page refreshes.
- **End-to-End Resilience Verification**:
  - **Intake Flow**: Verified that failures in the 10,000 TZS order generation or initial message delivery no longer block the creation of the legal matter or the redirection to the Appointments dashboard.
  - **State Machine Integrity**: Confirmed that `api.confirmAppointment` correctly handles the atomic transition from "PENDING" to "CONFIRMED" while generating the necessary `calendar_events` with shared visibility.
- **Global Notification Architecture**:
  - Migrated notification state and UI logic to `App.jsx` and `WorkspaceHeader.jsx` to provide a unified experience across all user roles.
  - Implemented real-time subscription via `api.subscribeNotifications` for instant updates on case requests and document revisions.
  - Centralized deep-linking navigation through `handleGlobalNavigate` to ensure seamless transitions from notifications to specific case workspaces.
- **Client Portal Harmonization**: Refactored `ClientPortal.jsx` to adopt the global "Sidebar + WorkspaceHeader" layout, ensuring UI/UX consistency with the Lawyer and Admin portals.
- **UI Consistency**: Standardized dark-mode select inputs across the portal to prevent "white-out" text issues in Chromium-based browsers.
