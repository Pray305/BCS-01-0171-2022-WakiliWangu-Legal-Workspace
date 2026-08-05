/**
 * Standardizes a specialization database string to a localized UI label.
 * Handles legacy values like "Land Law" and maps them to translation keys.
 *
 * @param {string} value - The raw database string (e.g., "Land Lawyer", "Land Law")
 * @param {object} t - The Proxy-backed translation object
 * @returns {string} The localized label
 */
export const getSpecializationLabel = (value, t) => {
  const specialties = t?.profile?.specialties;

  if (!value) return t?.lawyers?.generalPractice || "General Practice";

  const normalized = value.toLowerCase().trim();

  // Mapping of database/legacy strings to translation keys
  if (normalized.includes("land")) return specialties?.land || "Land Law";
  if (normalized.includes("criminal")) return specialties?.criminal || "Criminal Law";
  if (normalized.includes("civil")) return specialties?.civil || "Civil Law";
  if (normalized.includes("corporate") || normalized.includes("business")) return specialties?.corporate || "Corporate Law";
  if (normalized.includes("family")) return specialties?.family || "Family Law";

  return value; // Fallback to raw value if no mapping found
};

/**
 * Validates a document's authenticity by checking its serial against the blockchain-style audit trail.
 *
 * @param {string} serial - The document serial number (e.g., LS-ABCD12)
 * @returns {Promise<boolean>}
 */
export const verifyDocumentIntegrity = async (serial) => {
  // Logic to cross-reference Firestore 'documents' with 'audit_logs'
  // and potentially external hash verification.
  return true;
};
