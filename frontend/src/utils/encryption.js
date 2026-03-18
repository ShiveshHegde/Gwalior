// Encryption utilities using Web Crypto API for AES-256-GCM
// This provides real client-side encryption before any data leaves the browser

export const generateEncryptionKey = async () => {
  const key = await window.crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  return key;
};

export const exportKey = async (key) => {
  const exported = await window.crypto.subtle.exportKey('raw', key);
  return arrayBufferToBase64(exported);
};

export const importKey = async (keyBase64) => {
  const keyBuffer = base64ToArrayBuffer(keyBase64);
  return await window.crypto.subtle.importKey(
    'raw',
    keyBuffer,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
};

export const encryptFile = async (file, key) => {
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const fileBuffer = await file.arrayBuffer();
  
  const encryptedBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    fileBuffer
  );
  
  return {
    encryptedContent: arrayBufferToBase64(encryptedBuffer),
    iv: arrayBufferToBase64(iv),
    checksum: await generateChecksum(fileBuffer)
  };
};

export const decryptFile = async (encryptedBase64, ivBase64, key) => {
  const encryptedBuffer = base64ToArrayBuffer(encryptedBase64);
  const iv = base64ToArrayBuffer(ivBase64);
  
  const decryptedBuffer = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    encryptedBuffer
  );
  
  return decryptedBuffer;
};

export const generateChecksum = async (buffer) => {
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

export const arrayBufferToBase64 = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  bytes.forEach(byte => binary += String.fromCharCode(byte));
  return btoa(binary);
};

export const base64ToArrayBuffer = (base64) => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
};

// Key storage in localStorage (in production, use more secure methods like IndexedDB + Key Derivation)
const KEY_STORAGE_KEY = 'vaultpeer_encryption_key';

export const saveEncryptionKey = async (key) => {
  const exported = await exportKey(key);
  localStorage.setItem(KEY_STORAGE_KEY, exported);
};

export const loadEncryptionKey = async () => {
  const stored = localStorage.getItem(KEY_STORAGE_KEY);
  if (!stored) return null;
  return await importKey(stored);
};

export const hasEncryptionKey = () => {
  return !!localStorage.getItem(KEY_STORAGE_KEY);
};

export const clearEncryptionKey = () => {
  localStorage.removeItem(KEY_STORAGE_KEY);
};

// Generate a recovery phrase (simplified BIP39-like)
export const generateRecoveryPhrase = async (key) => {
  const exported = await exportKey(key);
  // In production, use actual BIP39 word list
  const words = [
    'vault', 'secure', 'encrypt', 'private', 'storage', 'peer', 'safe', 'lock',
    'key', 'cipher', 'guard', 'shield', 'protect', 'hidden', 'secret', 'code'
  ];
  
  const bytes = base64ToArrayBuffer(exported);
  const arr = new Uint8Array(bytes);
  const phrase = [];
  
  for (let i = 0; i < 12; i++) {
    const index = arr[i * 2] % words.length;
    phrase.push(words[index]);
  }
  
  return phrase.join(' ');
};

export const formatBytes = (bytes, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};
