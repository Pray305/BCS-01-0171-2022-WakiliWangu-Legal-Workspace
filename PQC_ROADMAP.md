# WakiliWangu PQC Migration Roadmap (2025-2026)

## 1. Executive Summary
As quantum computing capabilities advance, the current RSA/ECC-based digital signatures and key exchanges are at risk. WakiliWangu's commitment to legal document integrity necessitates a transition to Post-Quantum Cryptography (PQC) to ensure long-term validity of stamped documents.

## 2. NIST Standard Adoption
We will align with NIST's Post-Quantum Cryptography Standardization project, focusing on:
- **ML-KEM (formerly CRYSTALS-Kyber)**: For secure key encapsulation.
- **ML-DSA (formerly CRYSTALS-Dilithium)**: For primary digital signatures on legal documents.
- **SLH-DSA (formerly SPHINCS+)**: As a secondary, stateless backup signature scheme.

## 3. Implementation Phases

### Phase 1: Hybrid Cryptography (Q4 2025)
- **Goal**: Introduce PQC signatures alongside current AES-GCM/ECDSA.
- **Action**: Implement "Dual-Signing" where documents contain both a standard signature and a CRYSTALS-Dilithium signature.
- **Benefit**: Retains compatibility with current systems while providing quantum-resistance.

### Phase 2: Quantum-Resistant Key Exchange (Q1 2026)
- **Goal**: Secure the PBKDF2/AES key derivation process.
- **Action**: Integrate Kyber-based key encapsulation for document vault secrets.
- **Storage**: Update Firestore schema to support larger PQC public keys and signature blobs.

### Phase 3: PQC-Only Transition (Q2 2026)
- **Goal**: Full migration of the "WAKILI03" file format.
- **Action**: Deprecate non-PQC formats for new matters.
- **Legacy Support**: Batch re-signing of 2023-2025 documents using PQC wrappers.

## 4. Technical Requirements
- **Library Selection**: Integration of `oqsprovider` (liboqs) via WebAssembly (Wasm) for client-side processing in `api.js`.
- **Schema Impact**: `documents.stamp_serial` will be complemented by a `pqc_signature` field (approx. 2.4KB - 4.6KB).
- **Performance**: Optimize Wasm modules to ensure signing/verification remains under 500ms on mobile devices.

## 5. Risk Assessment
- **Key Size**: PQC keys are significantly larger than ECDSA; potential impact on Firestore document size limits (1MB). Mitigation: Store large signature blobs in Firebase Storage as sidecar files if necessary.
- **Browser Support**: Heavy reliance on WebAssembly. Performance benchmarks required for low-end Android devices in the region.
