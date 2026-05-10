import crypto from "crypto";
import { generateSecret, verifySync, generateSync, generateURI } from "otplib";
import { logger } from "@/lib/logger";
// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------
// TOTP_ENCRYPTION_KEY must be a 64-character hex string (32 bytes).
// Generate with: node -e "logger.info(require('crypto').randomBytes(32).toString('hex'))"
const ENCRYPTION_KEY = process.env.TOTP_ENCRYPTION_KEY!;
const IV_LENGTH = 16; // AES block size

// Shared generate options (30s period, 6 digits)
const TOTP_GENERATE_OPTIONS = {
  strategy: "totp" as const,
  digits: 6,
  period: 30,
};

// Verify options (adds ±1 step clock skew tolerance)
const TOTP_VERIFY_OPTIONS = {
  ...TOTP_GENERATE_OPTIONS,
  epochTolerance: 1, // allow ±30s of clock skew
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function getKeyBuffer(): Buffer {
  if (!ENCRYPTION_KEY || ENCRYPTION_KEY.length !== 64) {
    throw new Error(
      "[TOTP] TOTP_ENCRYPTION_KEY must be a 64-character hex string (32 bytes). " +
        "Generate with: node -e \"logger.info(require('crypto').randomBytes(32).toString('hex'))\""
    );
  }
  return Buffer.from(ENCRYPTION_KEY, "hex");
}

// ---------------------------------------------------------------------------
// Secret generation
// ---------------------------------------------------------------------------
/** Generate a new raw Base32 TOTP secret (e.g. "JBSWY3DPEHPK3PXP"). */
export function generateTotpSecret(): string {
  return generateSecret({ length: 20 });
}

// ---------------------------------------------------------------------------
// Encryption / Decryption (AES-256-CBC)
// ---------------------------------------------------------------------------
/** Encrypt a raw TOTP secret before storing it in the database. */
export function encryptSecret(plaintext: string): string {
  const key = getKeyBuffer();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  // Store as "ivHex:encryptedHex"
  return iv.toString("hex") + ":" + encrypted.toString("hex");
}

/** Decrypt an encrypted TOTP secret retrieved from the database. */
export function decryptSecret(ciphertext: string): string {
  const [ivHex, encHex] = ciphertext.split(":");
  if (!ivHex || !encHex) throw new Error("[TOTP] Invalid ciphertext format.");
  const key = getKeyBuffer();
  const iv = Buffer.from(ivHex, "hex");
  const encrypted = Buffer.from(encHex, "hex");
  const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

// ---------------------------------------------------------------------------
// TOTP verification
// ---------------------------------------------------------------------------
/**
 * Verify a 6-digit TOTP token against an **encrypted** secret (as stored in DB).
 */
export function verifyTotpToken(token: string, encryptedSecret: string): boolean {
  try {
    const secret = decryptSecret(encryptedSecret);
    const result = verifySync({ ...TOTP_VERIFY_OPTIONS, token, secret });
    return result.valid;
  } catch {
    return false;
  }
}

/**
 * Verify a 6-digit TOTP token against a **plaintext** secret.
 * Used during 2FA setup confirmation (before the secret is encrypted & saved).
 */
export function verifyTotpTokenRaw(token: string, plainSecret: string): boolean {
  try {
    const result = verifySync({ ...TOTP_VERIFY_OPTIONS, token, secret: plainSecret });
    return result.valid;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Current token (useful for debugging / testing only)
// ---------------------------------------------------------------------------
export function getCurrentTotpToken(plainSecret: string): string {
  return generateSync({ ...TOTP_GENERATE_OPTIONS, secret: plainSecret });
}

// ---------------------------------------------------------------------------
// QR code URI
// ---------------------------------------------------------------------------
/**
 * Generate an otpauth:// URI for use in QR code generation.
 * @param secret  Raw (plaintext) Base32 secret
 * @param label   Human-readable label shown in the authenticator app (e.g. admin login ID)
 */
export function getTotpUri(secret: string, label: string): string {
  return generateURI({
    strategy: "totp",
    issuer: "Prepdha",
    label,
    secret,
    digits: 6,
    period: 30,
  });
}
