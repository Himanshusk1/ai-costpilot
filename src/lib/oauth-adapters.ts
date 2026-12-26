import crypto from "crypto";

export type EmailProviderId = "gmail" | "outlook";

export interface EmailDiscoveryCandidate {
  id: string;
  provider: EmailProviderId;
  serviceDetected: string;
  evidenceType: "receipt_subject" | "invoice_sender" | "billing_notification";
  confidence: "high" | "medium";
  evidenceDate: string;
  note: string;
}

export interface EmailAdapterStatus {
  provider: EmailProviderId;
  displayName: string;
  configured: boolean;
  requestedScopes: string[];
  privacySummary: string;
}

export function getEmailAdapterStatuses(): EmailAdapterStatus[] {
  return [
    {
      provider: "gmail",
      displayName: "Google Workspace / Gmail",
      configured: Boolean(process.env.GOOGLE_OAUTH_CLIENT_ID && process.env.GOOGLE_OAUTH_CLIENT_SECRET),
      requestedScopes: ["https://www.googleapis.com/auth/gmail.metadata"],
      privacySummary:
        "Metadata-only OAuth access (sender, subject, date). Never requests your password and never stores unrelated email bodies.",
    },
    {
      provider: "outlook",
      displayName: "Microsoft Outlook / 365",
      configured: Boolean(process.env.MICROSOFT_OAUTH_CLIENT_ID && process.env.MICROSOFT_OAUTH_CLIENT_SECRET),
      requestedScopes: ["Mail.ReadBasic"],
      privacySummary:
        "Read-basic metadata scope to detect AI billing notifications. Tokens are encrypted server-side with AES-256-GCM and never exposed to browsers.",
    },
  ];
}

/**
 * Encrypts sensitive OAuth tokens at rest using AES-256-GCM.
 */
function deriveEncryptionKey(secret?: string): Buffer {
  const raw = secret || process.env.OAUTH_TOKEN_ENCRYPTION_KEY || process.env.AUTH_SESSION_SECRET || "dev-ephemeral-aivanta-key";
  return crypto.createHash("sha256").update(raw).digest();
}

export function encryptToken(plaintext: string, secret?: string): string {
  const key = deriveEncryptionKey(secret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${authTag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptToken(ciphertext: string, secret?: string): string | null {
  const parts = ciphertext.split(".");
  if (parts.length !== 3) return null;
  try {
    const [ivB64, tagB64, dataB64] = parts;
    const key = deriveEncryptionKey(secret);
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(ivB64, "base64url")
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataB64, "base64url")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}
