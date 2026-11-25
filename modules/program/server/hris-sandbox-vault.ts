import 'server-only';
import crypto from 'node:crypto';

export interface SandboxSecretStoreResult {
  ok: true;
  secretRef: string;
  maskedHint: string;
}

export interface SandboxSecretStoreFailure {
  ok: false;
  safeErrorCode: 'ERR-VAULT';
}

export type StoreSandboxSecretResult =
  | SandboxSecretStoreResult
  | SandboxSecretStoreFailure;

export interface HrisSandboxVaultAdapter {
  storeSecret(input: {
    companyId: string;
    plaintextSecret: string;
  }): Promise<StoreSandboxSecretResult>;
  retrieveSecret(secretRef: string): Promise<string | null>;
  revokeSecret(secretRef: string): Promise<void>;
}

interface EncryptedVaultEntry {
  ivHex: string;
  authTagHex: string;
  cipherTextHex: string;
  createdAtIso: string;
}

const globalForVault = globalThis as unknown as {
  orcaHrisSandboxVault?: Map<string, EncryptedVaultEntry>;
};

const vaultStore =
  globalForVault.orcaHrisSandboxVault ?? new Map<string, EncryptedVaultEntry>();

if (process.env.NODE_ENV !== 'production') {
  globalForVault.orcaHrisSandboxVault = vaultStore;
}

function deriveVaultKey(): Buffer {
  const baseSecret =
    process.env.HRIS_SANDBOX_VAULT_KEY?.trim() ||
    process.env.JWT_SECRET?.trim() ||
    'orca-sandbox-ephemeral-vault-key-dev-only';
  return crypto.createHash('sha256').update(baseSecret).digest();
}

/**
 * Menghasilkan petunjuk non-sensitif untuk UI (misal "••••5678") tanpa mengekspos nilai rahasia.
 */
export function createMaskedCredentialHint(rawSecret: string): string {
  const trimmed = rawSecret.trim();
  if (trimmed.length <= 4) {
    return '••••';
  }
  const suffix = trimmed.slice(-4);
  return `••••${suffix}`;
}

function encryptSecret(plaintext: string): EncryptedVaultEntry {
  const key = deriveVaultKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return {
    ivHex: iv.toString('hex'),
    authTagHex: authTag.toString('hex'),
    cipherTextHex: encrypted.toString('hex'),
    createdAtIso: new Date().toISOString(),
  };
}

function decryptSecret(entry: EncryptedVaultEntry): string | null {
  try {
    const key = deriveVaultKey();
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      key,
      Buffer.from(entry.ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(entry.authTagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(entry.cipherTextHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

/**
 * Adapter Secret Vault sandbox default:
 * - Mengenkripsi kredensial dengan AES-256-GCM dan hanya mengembalikan `credentialSecretRef`.
 * - Database aplikasi tidak pernah menerima plaintext secret.
 * - Mendukung simulasi kegagalan vault (AF-07) bila token uji bernilai khusus `vault` atau `vault_error`.
 */
export const defaultHrisSandboxVault: HrisSandboxVaultAdapter = {
  async storeSecret({ companyId, plaintextSecret }): Promise<StoreSandboxSecretResult> {
    const trimmed = plaintextSecret.trim();
    const lower = trimmed.toLowerCase();

    if (
      !trimmed ||
      lower === 'vault' ||
      lower === 'vault_error' ||
      lower === 'simulate_vault_error'
    ) {
      return { ok: false, safeErrorCode: 'ERR-VAULT' };
    }

    const secretId = crypto.randomUUID();
    const secretRef = `vault://sandbox/hris/${companyId}/${secretId}`;
    vaultStore.set(secretRef, encryptSecret(trimmed));

    return {
      ok: true,
      secretRef,
      maskedHint: createMaskedCredentialHint(trimmed),
    };
  },

  async retrieveSecret(secretRef: string): Promise<string | null> {
    if (!secretRef.startsWith('vault://sandbox/hris/')) {
      return null;
    }
    const entry = vaultStore.get(secretRef);
    if (!entry) {
      return null;
    }
    return decryptSecret(entry);
  },

  async revokeSecret(secretRef: string): Promise<void> {
    vaultStore.delete(secretRef);
  },
};
