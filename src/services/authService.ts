/**
 * Sputnik ABV-IIITM Client-Side Authentication & Session Management Service
 * Emulates ABV-IIITM CAS/LDAP single sign-on with dual-persona support
 */

import {
  UserPersona,
  AuthSession,
  UserRole,
  ValidationResult,
  MockAuthOptions,
} from '../types/sputnik';

export const STORAGE_KEY = 'sputnik_auth_session';

// ==========================================
// Canonical Demo Presets
// ==========================================

export const STUDENT_PRESET: Readonly<UserPersona> = Object.freeze({
  id: 'std_aditya_2023bcs042',
  name: 'Aditya Sharma',
  role: 'student',
  identifier: '2023BCS-042',
  email: 'aditya.bcs23@iiitm.ac.in',
  department: 'Department of Computer Science',
  hostelOrOffice: 'Aravali Boys Hostel (BH-1), Room #214',
  programOrDesignation: 'B.Tech Computer Science & Engineering (2nd Year)',
});

export const FACULTY_PRESET: Readonly<UserPersona> = Object.freeze({
  id: 'fac_kvsharma_108',
  name: 'Dr. K. V. Sharma',
  role: 'faculty',
  identifier: 'FAC-CS-108',
  email: 'kvsharma@iiitm.ac.in',
  department: 'Department of Computer Applications & IT',
  hostelOrOffice: 'Academic Block, Chamber #304',
  programOrDesignation: 'Associate Professor & Member of Senate',
});

// ==========================================
// In-Memory Storage Fallback (Node.js & SSR safe)
// ==========================================

let memoryStore: Record<string, string> = {};

function isLocalStorageAvailable(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.localStorage !== 'undefined' &&
      window.localStorage !== null
    );
  } catch {
    return false;
  }
}

function getRawItem(key: string): string | null {
  if (isLocalStorageAvailable()) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      // Fallback if browser security sandbox blocks localStorage
    }
  }
  return memoryStore[key] ?? null;
}

function setRawItem(key: string, value: string): void {
  memoryStore[key] = value;
  if (isLocalStorageAvailable()) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Guard against quota exceeded or private browsing restrictions
    }
  }
}

function removeRawItem(key: string): void {
  delete memoryStore[key];
  if (isLocalStorageAvailable()) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Safe noop
    }
  }
}

// For unit test reset
export function _resetMemoryStore(): void {
  memoryStore = {};
}

// ==========================================
// Storage Operations
// ==========================================

export function getStoredSession(): AuthSession | null {
  try {
    const raw = getRawItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      parsed.isAuthenticated === true &&
      typeof parsed.token === 'string' &&
      parsed.token.length > 0 &&
      typeof parsed.loginTimestamp === 'string' &&
      parsed.user &&
      typeof parsed.user === 'object' &&
      typeof parsed.user.id === 'string' &&
      (parsed.user.role === 'student' || parsed.user.role === 'faculty') &&
      typeof parsed.user.identifier === 'string' &&
      typeof parsed.user.email === 'string'
    ) {
      return parsed as AuthSession;
    }
    clearSession();
    return null;
  } catch {
    clearSession();
    return null;
  }
}

export function saveSession(session: AuthSession): void {
  try {
    const serialized = JSON.stringify(session);
    setRawItem(STORAGE_KEY, serialized);
  } catch {
    // Gracefully handle storage errors
  }
}

export function clearSession(): void {
  removeRawItem(STORAGE_KEY);
}

// ==========================================
// Validation Logic
// ==========================================

export function validateEmail(email: string): ValidationResult {
  const trimmed = email.trim();
  if (!trimmed) {
    return { isValid: false, error: 'Institutional email address is required.' };
  }
  const emailRegex = /^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9.-]+\.)?iiitm\.ac\.in$/i;
  if (!emailRegex.test(trimmed)) {
    return {
      isValid: false,
      error: 'Email must belong to the official ABV-IIITM domain (@iiitm.ac.in).',
    };
  }
  return { isValid: true };
}

export function validateRollNumber(rollNumber: string): ValidationResult {
  const trimmed = rollNumber.trim().toUpperCase();
  if (!trimmed) {
    return { isValid: false, error: 'Student roll number is required.' };
  }
  const rollRegex = /^20\d{2}[A-Z]{3,4}-\d{3}$/;
  if (!rollRegex.test(trimmed)) {
    return {
      isValid: false,
      error: 'Invalid roll number format. Expected format: YYYY<BRANCH>-<NUM> (e.g. 2023BCS-042).',
    };
  }
  return { isValid: true };
}

export function validateFacultyId(facultyId: string): ValidationResult {
  const trimmed = facultyId.trim().toUpperCase();
  if (!trimmed) {
    return { isValid: false, error: 'Faculty ID code is required.' };
  }
  const facRegex = /^FAC-[A-Z]{2,4}-\d{2,4}$/;
  if (!facRegex.test(trimmed)) {
    return {
      isValid: false,
      error: 'Invalid faculty code format. Expected format: FAC-<DEPT>-<NUM> (e.g. FAC-CS-108).',
    };
  }
  return { isValid: true };
}

export function validateIdentifier(identifier: string, role: UserRole): ValidationResult {
  const trimmed = identifier.trim();
  if (!trimmed) {
    return {
      isValid: false,
      error:
        role === 'student'
          ? 'Student roll number or institute email is required.'
          : 'Faculty code or institute email is required.',
    };
  }
  if (trimmed.includes('@')) {
    return validateEmail(trimmed);
  }
  return role === 'student' ? validateRollNumber(trimmed) : validateFacultyId(trimmed);
}

export function validatePasscode(passcode: string): ValidationResult {
  if (!passcode || passcode.trim().length === 0) {
    return { isValid: false, error: 'Passcode is required.' };
  }
  if (passcode.trim().length < 4) {
    return { isValid: false, error: 'Passcode must be at least 4 characters.' };
  }
  return { isValid: true };
}

// ==========================================
// Token & Auth Synthesis
// ==========================================

/**
 * Generates a deterministic institutional CAS token.
 * Computes a deterministic 5-character hex hash from the identifier so that
 * the same institutional credentials produce reproducible CAS session tickets.
 */
export function generateCasToken(
  identifier = 'DEFAULT',
  prefix = 'CAS-IIITM',
  year: number | string = new Date().getFullYear()
): string {
  let hash = 2166136261;
  const str = identifier.trim().toUpperCase();
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  // Avalanche / finalizer mixing
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;
  const hexHash = (hash >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 5);
  return `${prefix}-${hexHash}-${year}`;
}

function synthesizePersona(identifier: string, role: UserRole): UserPersona {
  const clean = identifier.trim();
  const isEmail = clean.includes('@');

  if (role === 'student') {
    const roll = isEmail ? '2023BCS-099' : clean.toUpperCase();
    const email = isEmail
      ? clean.toLowerCase()
      : `${clean.toLowerCase().replace('-', '.')}@iiitm.ac.in`;
    const username = email.split('@')[0];
    const formattedName =
      username
        .split(/[._-]/)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .filter((part) => !/\d/.test(part))
        .join(' ') || `Student ${roll}`;

    return {
      id: `std_${clean.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
      name: formattedName,
      role: 'student',
      identifier: roll,
      email,
      department: 'Department of Computer Science',
      hostelOrOffice: 'Campus Hostel',
      programOrDesignation: 'B.Tech / Integrated Student',
    };
  } else {
    const facId = isEmail ? 'FAC-CS-999' : clean.toUpperCase();
    const email = isEmail
      ? clean.toLowerCase()
      : `${clean.toLowerCase().replace(/[^a-z0-9]/g, '')}@iiitm.ac.in`;
    const username = email.split('@')[0];
    const formattedName =
      username
        .split(/[._-]/)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .filter((part) => !/\d/.test(part))
        .join(' ') || `Faculty ${facId}`;

    return {
      id: `fac_${clean.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
      name: `Dr. ${formattedName}`,
      role: 'faculty',
      identifier: facId,
      email,
      department: 'Department of Computer Applications & IT',
      hostelOrOffice: 'Academic Block, Faculty Wing',
      programOrDesignation: 'Faculty Member',
    };
  }
}

/**
 * Emulates ABV-IIITM CAS/LDAP authentication with simulated network latency
 */
export async function mockAuthenticate(
  identifier: string,
  passcode: string,
  role: UserRole,
  options: MockAuthOptions = {}
): Promise<AuthSession> {
  const cleanId = identifier.trim();
  const cleanPasscode = passcode.trim();

  // Defensive validation checks
  const idValidation = validateIdentifier(cleanId, role);
  if (!idValidation.isValid) {
    throw new Error(idValidation.error || 'Invalid credentials');
  }

  const passValidation = validatePasscode(cleanPasscode);
  if (!passValidation.isValid) {
    throw new Error(passValidation.error || 'Invalid passcode');
  }

  // Simulate CAS network latency (default 350ms, or 0ms in tests)
  const latency = options.latencyMs !== undefined ? options.latencyMs : 350;
  if (latency > 0) {
    await new Promise((resolve) => setTimeout(resolve, latency));
  }

  // Check preset match (case-insensitive for both identifier and email)
  let resolvedUser: UserPersona;
  const lowerId = cleanId.toLowerCase();

  if (
    role === 'student' &&
    (lowerId === STUDENT_PRESET.identifier.toLowerCase() ||
      lowerId === STUDENT_PRESET.email.toLowerCase())
  ) {
    resolvedUser = { ...STUDENT_PRESET };
  } else if (
    role === 'faculty' &&
    (lowerId === FACULTY_PRESET.identifier.toLowerCase() ||
      lowerId === FACULTY_PRESET.email.toLowerCase())
  ) {
    resolvedUser = { ...FACULTY_PRESET };
  } else {
    // Dynamic persona synthesis for custom valid inputs
    resolvedUser = synthesizePersona(cleanId, role);
  }

  const session: AuthSession = {
    isAuthenticated: true,
    user: resolvedUser,
    loginTimestamp: new Date().toISOString(),
    token: generateCasToken(resolvedUser.identifier),
  };

  saveSession(session);
  return session;
}
