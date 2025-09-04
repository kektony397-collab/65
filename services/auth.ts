
import type { User } from '../types';

const ITERATIONS = 100000;
const KEY_LENGTH = 64;
const HASH_ALGORITHM = 'SHA-256';

// Helper to convert ArrayBuffer to hex string
function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// Helper to convert hex string to ArrayBuffer
function hexToBuffer(hex: string): ArrayBuffer {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < hex.length; i += 2) {
        bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
    }
    return bytes.buffer;
}

export async function hashPassword(password: string, saltHex?: string) {
  const salt = saltHex ? hexToBuffer(saltHex) : window.crypto.getRandomValues(new Uint8Array(16));
  const encoder = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  
  const derivedKey = await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: ITERATIONS,
      hash: HASH_ALGORITHM,
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );

  const keyBuffer = await window.crypto.subtle.exportKey('raw', derivedKey);
  
  return {
    passwordHash: bufferToHex(keyBuffer),
    salt: bufferToHex(salt),
  };
}

export async function verifyPassword(password: string, user: User): Promise<boolean> {
    if (!user.salt || !user.passwordHash) return false;
    const { passwordHash: newHash } = await hashPassword(password, user.salt);
    return newHash === user.passwordHash;
}
