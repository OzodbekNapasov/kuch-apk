/** Sinxronlash kodi: 20 tasodifiy bayt → 32 ta base32 belgi (A–Z, 2–7), ko'rsatishda 4 tadan guruhlanadi. */
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function generateSyncCode(bytes: Uint8Array = crypto.getRandomValues(new Uint8Array(20))): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  return out;
}

/** Foydalanuvchi kiritgan kod: kichik harf, bo'shliq, tire — farqi yo'q. 0/1/8 ko'pincha O/I/B bilan adashtiriladi. */
export function normalizeSyncCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/0/g, "O")
    .replace(/1/g, "I")
    .replace(/8/g, "B")
    .replace(/[^A-Z2-7]/g, "");
}

export const isSyncCode = (code: string) => /^[A-Z2-7]{32}$/.test(code);

export const formatSyncCode = (code: string) => code.match(/.{1,4}/g)?.join("-") ?? code;
