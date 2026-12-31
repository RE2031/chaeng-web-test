// Store builds: a 노트 that a test build of 2026-12-21 locked with a password is not opened here and stays as it is; only the
// internal test build can open it (qa/note-unlock.js takes this file's place there). No encryption or decryption of the
// app's own in this file since 2026-12-22. noteDigest is a SHA-256 fingerprint (a hash, not encryption): it tells whether
// a note was already moved, and that the text written is the text read back.
export class WrongPassword extends Error{}
export const canOpenLockedNotes=()=>false;
export async function openLockedNote(){throw new Error('locked notes open in the internal test build only')}
export async function noteDigest(value){return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value))))))}
