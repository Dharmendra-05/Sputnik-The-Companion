/**
 * Sputnik ABV-IIITM Authentication & Session Subsystem Test Suite
 * Runner: npx tsx --test src/services/authService.test.ts
 */

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  STUDENT_PRESET,
  FACULTY_PRESET,
  mockAuthenticate,
  getStoredSession,
  saveSession,
  clearSession,
  validateEmail,
  validateRollNumber,
  validateFacultyId,
  validateIdentifier,
  validatePasscode,
  generateCasToken,
  _resetMemoryStore,
  STORAGE_KEY,
} from './authService';
import { AuthSession } from '../types/sputnik';

// ============================================================================
// W3C-Compliant In-Memory Storage Mock for Headless Node.js Test Environment
// ============================================================================

class MockLocalStorage implements Storage {
  private store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
}

// ============================================================================
// Main Test Suite
// ============================================================================

describe('authService: ABV-IIITM Academic Authentication & Session Management', () => {
  let mockStorage: MockLocalStorage;

  beforeEach(() => {
    mockStorage = new MockLocalStorage();
    try {
      Object.defineProperty(globalThis, 'localStorage', {
        value: mockStorage,
        writable: true,
        configurable: true,
      });
    } catch {
      (globalThis as any).localStorage = mockStorage;
    }

    if (typeof (globalThis as any).window === 'undefined') {
      (globalThis as any).window = globalThis;
    }

    try {
      Object.defineProperty((globalThis as any).window, 'localStorage', {
        value: mockStorage,
        writable: true,
        configurable: true,
      });
    } catch {
      (globalThis as any).window.localStorage = mockStorage;
    }

    _resetMemoryStore();
  });

  afterEach(() => {
    mockStorage.clear();
    _resetMemoryStore();
  });

  // --------------------------------------------------------------------------
  // Suite 1: Canonical Institutional Presets Integrity
  // --------------------------------------------------------------------------
  describe('1. Canonical Institutional Presets', () => {
    it('1.1 STUDENT_PRESET possesses valid student persona attributes', () => {
      assert.equal(STUDENT_PRESET.id, 'std_aditya_2023bcs042');
      assert.equal(STUDENT_PRESET.name, 'Aditya Sharma');
      assert.equal(STUDENT_PRESET.role, 'student');
      assert.equal(STUDENT_PRESET.identifier, '2023BCS-042');
      assert.equal(STUDENT_PRESET.email, 'aditya.bcs23@iiitm.ac.in');
      assert.equal(STUDENT_PRESET.department, 'Department of Computer Science');
      assert.ok(STUDENT_PRESET.hostelOrOffice.includes('Aravali Boys Hostel'));
      assert.ok(STUDENT_PRESET.programOrDesignation.includes('B.Tech'));
    });

    it('1.2 FACULTY_PRESET possesses valid faculty persona attributes', () => {
      assert.equal(FACULTY_PRESET.id, 'fac_kvsharma_108');
      assert.equal(FACULTY_PRESET.name, 'Dr. K. V. Sharma');
      assert.equal(FACULTY_PRESET.role, 'faculty');
      assert.equal(FACULTY_PRESET.identifier, 'FAC-CS-108');
      assert.equal(FACULTY_PRESET.email, 'kvsharma@iiitm.ac.in');
      assert.equal(FACULTY_PRESET.department, 'Department of Computer Applications & IT');
      assert.ok(FACULTY_PRESET.hostelOrOffice.includes('Academic Block'));
      assert.ok(FACULTY_PRESET.programOrDesignation.includes('Associate Professor'));
    });

    it('1.3 Presets are immutable frozen objects', () => {
      assert.ok(Object.isFrozen(STUDENT_PRESET));
      assert.ok(Object.isFrozen(FACULTY_PRESET));
    });
  });

  // --------------------------------------------------------------------------
  // Suite 2: Student Authentication Flow
  // --------------------------------------------------------------------------
  describe('2. Student Authentication Flow', () => {
    it('2.1 Authenticates with roll number 2023BCS-042 and returns student session', async () => {
      const session = await mockAuthenticate('2023BCS-042', 'iiitm2024', 'student', {
        latencyMs: 0,
      });

      assert.equal(session.isAuthenticated, true);
      assert.equal(session.user.role, 'student');
      assert.equal(session.user.identifier, '2023BCS-042');
      assert.equal(session.user.name, 'Aditya Sharma');
      assert.equal(session.user.email, 'aditya.bcs23@iiitm.ac.in');
      assert.ok(session.token.startsWith('CAS-IIITM-'));
      assert.ok(!isNaN(Date.parse(session.loginTimestamp)));
    });

    it('2.2 Authenticates with student institutional email', async () => {
      const session = await mockAuthenticate('aditya.bcs23@iiitm.ac.in', 'iiitm2024', 'student', {
        latencyMs: 0,
      });

      assert.equal(session.isAuthenticated, true);
      assert.equal(session.user.role, 'student');
      assert.equal(session.user.identifier, '2023BCS-042');
      assert.equal(session.user.name, 'Aditya Sharma');
    });

    it('2.3 Handles case-insensitive roll number and email matching', async () => {
      const s1 = await mockAuthenticate('2023bcs-042', 'iiitm2024', 'student', { latencyMs: 0 });
      assert.equal(s1.isAuthenticated, true);
      assert.equal(s1.user.name, 'Aditya Sharma');

      const s2 = await mockAuthenticate('ADITYA.BCS23@IIITM.AC.IN', 'iiitm2024', 'student', {
        latencyMs: 0,
      });
      assert.equal(s2.isAuthenticated, true);
      assert.equal(s2.user.name, 'Aditya Sharma');
    });

    it('2.4 Handles whitespace trimming on inputs', async () => {
      const session = await mockAuthenticate('   2023BCS-042   ', '  iiitm2024  ', 'student', {
        latencyMs: 0,
      });
      assert.equal(session.isAuthenticated, true);
      assert.equal(session.user.identifier, '2023BCS-042');
    });

    it('2.5 Synthesizes persona for valid non-preset student roll number', async () => {
      const session = await mockAuthenticate('2024BCS-099', 'iiitm2024', 'student', {
        latencyMs: 0,
      });
      assert.equal(session.isAuthenticated, true);
      assert.equal(session.user.role, 'student');
      assert.equal(session.user.identifier, '2024BCS-099');
      assert.ok(session.user.email.endsWith('@iiitm.ac.in'));
    });
  });

  // --------------------------------------------------------------------------
  // Suite 3: Faculty Authentication Flow
  // --------------------------------------------------------------------------
  describe('3. Faculty Authentication Flow', () => {
    it('3.1 Authenticates with faculty ID FAC-CS-108 and returns faculty session', async () => {
      const session = await mockAuthenticate('FAC-CS-108', 'iiitm2024', 'faculty', {
        latencyMs: 0,
      });

      assert.equal(session.isAuthenticated, true);
      assert.equal(session.user.role, 'faculty');
      assert.equal(session.user.identifier, 'FAC-CS-108');
      assert.equal(session.user.name, 'Dr. K. V. Sharma');
      assert.equal(session.user.email, 'kvsharma@iiitm.ac.in');
      assert.ok(session.token.startsWith('CAS-IIITM-'));
      assert.ok(!isNaN(Date.parse(session.loginTimestamp)));
    });

    it('3.2 Authenticates with faculty institutional email', async () => {
      const session = await mockAuthenticate('kvsharma@iiitm.ac.in', 'iiitm2024', 'faculty', {
        latencyMs: 0,
      });

      assert.equal(session.isAuthenticated, true);
      assert.equal(session.user.role, 'faculty');
      assert.equal(session.user.identifier, 'FAC-CS-108');
      assert.equal(session.user.name, 'Dr. K. V. Sharma');
    });

    it('3.3 Handles case-insensitive faculty code matching', async () => {
      const session = await mockAuthenticate('fac-cs-108', 'iiitm2024', 'faculty', {
        latencyMs: 0,
      });
      assert.equal(session.isAuthenticated, true);
      assert.equal(session.user.name, 'Dr. K. V. Sharma');
    });

    it('3.4 Handles whitespace trimming on faculty inputs', async () => {
      const session = await mockAuthenticate('  FAC-CS-108  ', 'iiitm2024', 'faculty', {
        latencyMs: 0,
      });
      assert.equal(session.isAuthenticated, true);
      assert.equal(session.user.identifier, 'FAC-CS-108');
    });

    it('3.5 Synthesizes persona for valid non-preset faculty code', async () => {
      const session = await mockAuthenticate('FAC-IT-021', 'iiitm2024', 'faculty', {
        latencyMs: 0,
      });
      assert.equal(session.isAuthenticated, true);
      assert.equal(session.user.role, 'faculty');
      assert.equal(session.user.identifier, 'FAC-IT-021');
      assert.ok(session.user.name.startsWith('Dr.'));
    });
  });

  // --------------------------------------------------------------------------
  // Suite 4: Form & Credential Validation / Meaningful Error Rejections
  // --------------------------------------------------------------------------
  describe('4. Input Validation & Meaningful Error Rejection', () => {
    it('4.1 Rejects empty or whitespace-only identifier', async () => {
      await assert.rejects(
        mockAuthenticate('', 'iiitm2024', 'student', { latencyMs: 0 }),
        /required|cannot be empty/i
      );

      await assert.rejects(
        mockAuthenticate('    ', 'iiitm2024', 'student', { latencyMs: 0 }),
        /required|cannot be empty/i
      );

      await assert.rejects(
        mockAuthenticate('', 'iiitm2024', 'faculty', { latencyMs: 0 }),
        /required|cannot be empty/i
      );
    });

    it('4.2 Rejects empty or short passcodes (< 4 characters)', async () => {
      await assert.rejects(
        mockAuthenticate('2023BCS-042', '', 'student', { latencyMs: 0 }),
        /passcode is required|at least 4 characters/i
      );

      await assert.rejects(
        mockAuthenticate('2023BCS-042', '12', 'student', { latencyMs: 0 }),
        /at least 4 characters/i
      );

      await assert.rejects(
        mockAuthenticate('FAC-CS-108', 'abc', 'faculty', { latencyMs: 0 }),
        /at least 4 characters/i
      );
    });

    it('4.3 Rejects malformed student roll numbers', async () => {
      const invalidRolls = ['12345', 'BCS-042', '2023-042', '2023BCS042', '1990BCS-001'];
      for (const roll of invalidRolls) {
        await assert.rejects(
          mockAuthenticate(roll, 'iiitm2024', 'student', { latencyMs: 0 }),
          /Invalid roll number format/i
        );
      }
    });

    it('4.4 Rejects non-ABV-IIITM email addresses', async () => {
      const nonIIITMEmails = ['aditya@gmail.com', 'user@yahoo.in', 'student@iiit.ac.in', '@iiitm.ac.in'];
      for (const email of nonIIITMEmails) {
        await assert.rejects(
          mockAuthenticate(email, 'iiitm2024', 'student', { latencyMs: 0 }),
          /@iiitm\.ac\.in/i
        );
      }
    });

    it('4.5 Rejects malformed faculty codes', async () => {
      const invalidCodes = ['1234', 'CS-108', 'FAC108', 'FACULTY-CS-108'];
      for (const code of invalidCodes) {
        await assert.rejects(
          mockAuthenticate(code, 'iiitm2024', 'faculty', { latencyMs: 0 }),
          /Invalid faculty code format/i
        );
      }
    });

    it('4.6 Rejects cross-role identifier mismatches', async () => {
      // Submitting student roll in faculty portal
      await assert.rejects(
        mockAuthenticate('2023BCS-042', 'iiitm2024', 'faculty', { latencyMs: 0 }),
        /Invalid faculty code format/i
      );

      // Submitting faculty code in student portal
      await assert.rejects(
        mockAuthenticate('FAC-CS-108', 'iiitm2024', 'student', { latencyMs: 0 }),
        /Invalid roll number format/i
      );
    });

    it('4.7 Modular validator functions return expected boolean and error feedback', () => {
      // validateEmail
      assert.equal(validateEmail('aditya.bcs23@iiitm.ac.in').isValid, true);
      assert.equal(validateEmail('aditya@gmail.com').isValid, false);
      assert.ok(validateEmail('aditya@gmail.com').error?.includes('@iiitm.ac.in'));

      // validateRollNumber
      assert.equal(validateRollNumber('2023BCS-042').isValid, true);
      assert.equal(validateRollNumber('2022IMG-015').isValid, true);
      assert.equal(validateRollNumber('BCS-042').isValid, false);

      // validateFacultyId
      assert.equal(validateFacultyId('FAC-CS-108').isValid, true);
      assert.equal(validateFacultyId('FAC-IT-021').isValid, true);
      assert.equal(validateFacultyId('CS-108').isValid, false);

      // validatePasscode
      assert.equal(validatePasscode('iiitm2024').isValid, true);
      assert.equal(validatePasscode('123').isValid, false);
      assert.equal(validatePasscode('').isValid, false);
    });
  });

  // --------------------------------------------------------------------------
  // Suite 5: Session Storage Persistence & Retrieval (saveSession & getStoredSession)
  // --------------------------------------------------------------------------
  describe('5. Session Storage Persistence & Retrieval', () => {
    it('5.1 Saves and retrieves an authenticated session correctly', () => {
      const session: AuthSession = {
        isAuthenticated: true,
        user: { ...STUDENT_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-TEST-2026',
      };

      saveSession(session);
      const retrieved = getStoredSession();

      assert.ok(retrieved !== null);
      assert.equal(retrieved.isAuthenticated, true);
      assert.equal(retrieved.user.identifier, '2023BCS-042');
      assert.equal(retrieved.user.name, 'Aditya Sharma');
      assert.equal(retrieved.token, 'CAS-IIITM-TEST-2026');
      assert.deepEqual(retrieved, session);
    });

    it('5.2 Overwrites existing session when new session is saved', () => {
      const studentSession: AuthSession = {
        isAuthenticated: true,
        user: { ...STUDENT_PRESET },
        loginTimestamp: '2026-11-06T10:00:00.000Z',
        token: 'CAS-IIITM-STU-2026',
      };
      saveSession(studentSession);

      const facultySession: AuthSession = {
        isAuthenticated: true,
        user: { ...FACULTY_PRESET },
        loginTimestamp: '2026-11-06T11:00:00.000Z',
        token: 'CAS-IIITM-FAC-2026',
      };
      saveSession(facultySession);

      const retrieved = getStoredSession();
      assert.ok(retrieved !== null);
      assert.equal(retrieved.user.role, 'faculty');
      assert.equal(retrieved.user.identifier, 'FAC-CS-108');
    });

    it('5.3 Returns null when storage is empty', () => {
      assert.equal(getStoredSession(), null);
    });

    it('5.4 Safely handles and purges corrupted JSON strings without throwing', () => {
      mockStorage.setItem(STORAGE_KEY, '{ malformed: json, missing closing brace');

      let session: AuthSession | null = null;
      assert.doesNotThrow(() => {
        session = getStoredSession();
      });

      assert.equal(session, null);
      // Confirms self-healing purged the corrupted key
      assert.equal(mockStorage.getItem(STORAGE_KEY), null);
    });

    it('5.5 Safely handles and purges invalid schema payloads', () => {
      // Incomplete schema: missing isAuthenticated and user
      mockStorage.setItem(STORAGE_KEY, JSON.stringify({ randomKey: true }));

      let session: AuthSession | null = null;
      assert.doesNotThrow(() => {
        session = getStoredSession();
      });

      assert.equal(session, null);
      assert.equal(mockStorage.getItem(STORAGE_KEY), null);
    });
  });

  // --------------------------------------------------------------------------
  // Suite 6: Session Storage Purging (clearSession)
  // --------------------------------------------------------------------------
  describe('6. Session Storage Purging', () => {
    it('6.1 Clears stored session completely', () => {
      const session: AuthSession = {
        isAuthenticated: true,
        user: { ...FACULTY_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-PURGE-2026',
      };

      saveSession(session);
      assert.ok(getStoredSession() !== null);

      clearSession();
      assert.equal(getStoredSession(), null);
      assert.equal(mockStorage.getItem(STORAGE_KEY), null);
    });

    it('6.2 clearSession is idempotent and safe when called repeatedly', () => {
      assert.doesNotThrow(() => {
        clearSession();
        clearSession();
        clearSession();
      });
      assert.equal(getStoredSession(), null);
    });

    it('6.3 clearSession preserves unrelated keys in storage', () => {
      mockStorage.setItem('sputnik_user_theme', 'light');
      mockStorage.setItem('sputnik_last_query', 'central mess timings');

      const session: AuthSession = {
        isAuthenticated: true,
        user: { ...STUDENT_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-ISO-2026',
      };
      saveSession(session);

      clearSession();

      assert.equal(getStoredSession(), null);
      assert.equal(mockStorage.getItem('sputnik_user_theme'), 'light');
      assert.equal(mockStorage.getItem('sputnik_last_query'), 'central mess timings');
    });
  });

  // --------------------------------------------------------------------------
  // Suite 7: Deterministic CAS Institutional Token Engine
  // --------------------------------------------------------------------------
  describe('7. Deterministic Institutional CAS Token Engine', () => {
    it('7.1 Generates token matching institutional CAS pattern', () => {
      const token = generateCasToken('2023BCS-042');
      assert.ok(token.startsWith('CAS-IIITM-'));
      assert.match(token, /^CAS-IIITM-[A-F0-9]{5}-\d{4}$/);
    });

    it('7.2 Deterministic reproducibility: identical inputs produce identical tokens', () => {
      const t1 = generateCasToken('2023BCS-042', 'CAS-IIITM', 2026);
      const t2 = generateCasToken('2023BCS-042', 'CAS-IIITM', 2026);
      assert.equal(t1, t2);
    });

    it('7.3 Token differentiation: distinct inputs produce distinct tokens', () => {
      const tStudent = generateCasToken('2023BCS-042', 'CAS-IIITM', 2026);
      const tFaculty = generateCasToken('FAC-CS-108', 'CAS-IIITM', 2026);
      assert.notEqual(tStudent, tFaculty);

      const tStudent2 = generateCasToken('2023BCS-043', 'CAS-IIITM', 2026);
      assert.notEqual(tStudent, tStudent2);
    });

    it('7.4 mockAuthenticate produces deterministic token across repeated logins', async () => {
      const s1 = await mockAuthenticate('2023BCS-042', 'iiitm2024', 'student', { latencyMs: 0 });
      const s2 = await mockAuthenticate('2023BCS-042', 'iiitm2024', 'student', { latencyMs: 0 });
      assert.equal(s1.token, s2.token);
    });

    it('7.5 Token reflects specified calendar year', () => {
      const t2026 = generateCasToken('2023BCS-042', 'CAS-IIITM', 2026);
      const t2027 = generateCasToken('2023BCS-042', 'CAS-IIITM', 2027);

      assert.ok(t2026.endsWith('-2026'));
      assert.ok(t2027.endsWith('-2027'));
      assert.notEqual(t2026, t2027);
    });
  });
});
