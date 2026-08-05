# WakiliWangu Deployment & Security Checklist

## Environment Variables
The application uses the following configuration in `src/lib/firebase.js`. For production, ensure these are either protected via Firebase App Check or moved to a CI/CD environment variable injection if using a custom build pipeline.

- `apiKey`
- `authDomain`
- `projectId`
- `storageBucket`
- `messagingSenderId`
- `appId`

## Security Hardening
- [x] **AES-GCM Encryption**: Document encryption is enforced client-side (4MB chunks).
- [x] **Firestore Rules**: Ensure `firestore.rules` restricts access based on `request.auth.uid` and user roles.
- [x] **Storage Rules**: Ensure `storage.rules` allows reads/writes only to authorized paths (e.g., `documents/{userId}/*`).
- [x] **Auth Backoff**: `api.me()` implements a 5-attempt backoff to handle Firebase propagation lag.
- [x] **Error Masking**: `handleFirebaseError` in `api.js` prevents leaking internal Firebase codes to the UI.
- [ ] **Data Minimization**: Ensure only necessary fields are sent to Firestore to avoid exceeding document size limits.

## Q3 2025 - 2026 Roadmap (Security & PQC)
- **Quantum-Resistant Layering (June 2026)**:
    - Plan: Integrate `Kyber` or `Dilithium` via a WebAssembly (Wasm) wrapper to provide a secondary signature layer on top of AES-GCM.
    - Potential Libraries: `oqs-provider` (OpenQuantumSafe), `liboqs`, or specialized JS wrappers like `pqc-js`.
    - Implementation: Store a PQC signature in document metadata to verify authenticity even against future quantum compute capabilities.
- **Zero-Knowledge Evidence Vault**:
    - Plan: Transition from direct document decryption to ZK-proofs for verifying document attributes (e.g., "Is this a valid Tanzanian Bar License?") without decrypting the full document.


## Build & Deploy
1. Run `npm run build` to generate the `dist` folder.
2. Deploy the `dist` folder to Firebase Hosting: `firebase deploy --only hosting`.
3. Validate CORS settings in `cors.json` if using cross-origin document fetching.
