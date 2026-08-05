# WakiliWangu Cryptography Documentation

This document outlines the cryptographic standards and implementations used within the WakiliWangu legal workspace to ensure data integrity and confidentiality.

## Encryption Standards

WakiliWangu employs **AES-GCM (Advanced Encryption Standard in Galois/Counter Mode)** for all document storage. This provides both confidentiality and authenticity (authenticated encryption).

### Key Derivation
Keys are derived from a user-provided or case-specific secret using **PBKDF2** (Password-Based Key Derivation Function 2):
- **Iterations**: 10,000
- **Hash Algorithm**: SHA-256
- **Salt**: `wakili-secure-salt-v1` (Static salt used for consistent key derivation for the same secret).
- **Derived Key Length**: 256 bits.

### File Format (WAKILI02)
Encrypted files (blobs) use a custom chunked format to support large files without crashing the browser memory.

| Offset | Length | Description |
| :--- | :--- | :--- |
| 0 | 8 bytes | Magic Header: `WAKILI02` |
| 8 | Variable | Series of Chunks |

#### Chunk Structure
Each chunk is structured as follows:
1. **Length** (4 bytes): Uint32 representing the length of (IV + Encrypted Data).
2. **IV** (12 bytes): Initialization Vector for AES-GCM.
3. **Encrypted Data**: The actual payload encrypted with the derived key.

### Chunking Logic
- **Chunk Size**: 4MB (4,194,304 bytes).
- Files smaller than 4MB will have a single chunk.
- Encryption and decryption are performed using the `Web Crypto API` (`crypto.subtle`).

## Document Integrity

### Digital Stamping
When a document is verified/stamped:
1. A unique **Stamp Serial** is generated.
2. A **QR Code** is generated containing a verification URL: `https://wakiliwangu.legal/verify/{SERIAL}`.
3. The PDF is modified using `pdf-lib` to overlay the stamp image, lawyer signature, serial number, and QR code.

### Public Verification
The verification portal in `src/components/PublicVerification.jsx` queries the Firestore `documents` collection using the `stamp_serial`. This ensures that even if a physical copy of the document exists, its authenticity can be verified against the digital record.

## Security Considerations

1. **Client-Side Processing**: Encryption and decryption happen entirely within the user's browser. The "secret" used for key derivation is never stored on the server in plain text.
2. **IV Uniqueness**: A new random 12-byte IV is generated for every single chunk, preventing replay attacks and pattern analysis.
3. **Authentication Tag**: AES-GCM automatically appends a 16-byte authentication tag to each encrypted chunk, ensuring that any tampering with the encrypted data will cause decryption to fail.

## Implementation Files
- `src/lib/api.js`: Contains `encryptBlob`, `decryptBlob`, and `getCryptoKey`.
- `src/lib/pdf-gen.js`: Handles PDF manipulation and QR code generation.
- `src/components/PublicVerification.jsx`: The public-facing authenticity check.
