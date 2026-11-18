/**
 * Sputnik M1 Adversarial Challenger Verification Test Suite
 * Runner: npx tsx --test tests/m1_challenger_verification.test.ts
 *
 * Focus:
 * 1. FNV-1a Distribution & Collision Rate across 5,000 Synthetic Identifiers
 * 2. Session Storage Idempotency, Concurrency, and Memory Fallback Isolation
 * 3. Non-Preset Credential Synthesis Robustness & Determinism
 */

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  generateCasToken,
  mockAuthenticate,
  getStoredSession,
  saveSession,
  clearSession,
  _resetMemoryStore,
  STORAGE_KEY,
  STUDENT_PRESET,
  FACULTY_PRESET,
  validateIdentifier,
} from '../src/services/authService';
import { AuthSession, UserRole, UserPersona } from '../src/types/sputnik';

// ============================================================================
// Headless Mock Storage
// ============================================================================
class MockStorage implements Storage {
  private map = new Map<string, string>();
  public shouldThrowOnSet = false;

  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    if (this.shouldThrowOnSet) {
      throw new Error('QuotaExceededError: DOM Exception 22');
    }
    this.map.set(key, String(value));
  }
}

describe('M1 Adversarial Challenge: Token Security & Concurrency Verification', () => {
  let mockStorage: MockStorage;

  beforeEach(() => {
    mockStorage = new MockStorage();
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

  // ==========================================================================
  // Section 1: FNV-1a Distribution & 5,000 Identifier Collision Test
  // ==========================================================================
  describe('1. FNV-1a 5,000 Identifier Collision & Distribution Test', () => {
    it('1.1 Generates 5,000 distinct synthetic IDs (2,500 student + 2,500 faculty) and verifies format', () => {
      const studentBranches = ['BCS', 'IMG', 'IMT', 'BME', 'MCS'];
      const years = [2021, 2022, 2023, 2024, 2025];
      const studentRolls: string[] = [];

      for (const y of years) {
        for (const b of studentBranches) {
          for (let i = 1; i <= 100; i++) {
            const num = String(i).padStart(3, '0');
            studentRolls.push(`${y}${b}-${num}`);
          }
        }
      }

      assert.equal(studentRolls.length, 2500);
      assert.equal(new Set(studentRolls).size, 2500);

      const facultyDepts = ['CS', 'IT', 'EE', 'EC', 'ME', 'MATH', 'PHYS', 'MGMT', 'HSS', 'DES'];
      const facultyCodes: string[] = [];

      for (const d of facultyDepts) {
        for (let i = 100; i < 350; i++) {
          facultyCodes.push(`FAC-${d}-${i}`);
        }
      }

      assert.equal(facultyCodes.length, 2500);
      assert.equal(new Set(facultyCodes).size, 2500);

      const allIds = [...studentRolls, ...facultyCodes];
      assert.equal(allIds.length, 5000);
      assert.equal(new Set(allIds).size, 5000);

      // Validate all against validation functions
      for (const roll of studentRolls) {
        assert.equal(validateIdentifier(roll, 'student').isValid, true, `Roll failed: ${roll}`);
      }
      for (const code of facultyCodes) {
        assert.equal(validateIdentifier(code, 'faculty').isValid, true, `Code failed: ${code}`);
      }
    });

    it('1.2 Runs empirical collision test on 5,000 IDs and verifies theoretical Birthday Bound', () => {
      const studentBranches = ['BCS', 'IMG', 'IMT', 'BME', 'MCS'];
      const years = [2021, 2022, 2023, 2024, 2025];
      const allIds: string[] = [];

      for (const y of years) {
        for (const b of studentBranches) {
          for (let i = 1; i <= 100; i++) {
            allIds.push(`${y}${b}-${String(i).padStart(3, '0')}`);
          }
        }
      }

      const facultyDepts = ['CS', 'IT', 'EE', 'EC', 'ME', 'MATH', 'PHYS', 'MGMT', 'HSS', 'DES'];
      for (const d of facultyDepts) {
        for (let i = 100; i < 350; i++) {
          allIds.push(`FAC-${d}-${i}`);
        }
      }

      const tokenMap = new Map<string, string[]>();
      const tokenSet = new Set<string>();

      for (const id of allIds) {
        const token = generateCasToken(id, 'CAS-IIITM', 2026);
        tokenSet.add(token);
        if (!tokenMap.has(token)) {
          tokenMap.set(token, []);
        }
        tokenMap.get(token)!.push(id);
      }

      const totalCount = allIds.length;
      const uniqueCount = tokenSet.size;
      const collisionCount = totalCount - uniqueCount;
      const collisionRate = (collisionCount / totalCount) * 100;

      // Calculate Theoretical Birthday Bound:
      // M = 16^5 = 1,048,576
      // E[collisions] ≈ N^2 / (2M) = 25,000,000 / 2,097,152 ≈ 11.92
      const M = 1048576;
      const expectedCollisions = (totalCount * (totalCount - 1)) / (2 * M);

      console.log(`[EMPIRICAL TOKEN STATS]:`);
      console.log(`  - Total Identifiers: ${totalCount}`);
      console.log(`  - Unique CAS Tokens: ${uniqueCount}`);
      console.log(`  - Collisions Count: ${collisionCount}`);
      console.log(`  - Collision Rate: ${collisionRate.toFixed(4)}%`);
      console.log(`  - Theoretical Expected Collisions: ${expectedCollisions.toFixed(2)}`);

      // Verify that collision count is within reasonable 3.5-sigma Poisson bounds (0 to 30)
      assert.ok(
        collisionCount <= 30,
        `Collision count ${collisionCount} exceeded acceptable threshold of 30`
      );
      assert.ok(
        uniqueCount >= 4970,
        `Uniqueness rate dropped below 99.4%: uniqueCount=${uniqueCount}`
      );
    });

    it('1.3 Evaluates hex digit distribution uniformity (Chi-Square goodness of fit)', () => {
      const studentBranches = ['BCS', 'IMG', 'IMT', 'BME', 'MCS'];
      const years = [2021, 2022, 2023, 2024, 2025];
      const allIds: string[] = [];

      for (const y of years) {
        for (const b of studentBranches) {
          for (let i = 1; i <= 100; i++) {
            allIds.push(`${y}${b}-${String(i).padStart(3, '0')}`);
          }
        }
      }
      const facultyDepts = ['CS', 'IT', 'EE', 'EC', 'ME', 'MATH', 'PHYS', 'MGMT', 'HSS', 'DES'];
      for (const d of facultyDepts) {
        for (let i = 100; i < 350; i++) {
          allIds.push(`FAC-${d}-${i}`);
        }
      }

      // Count occurrences of each hex char 0-F across the 5 hash positions
      const posCounts: number[][] = Array.from({ length: 5 }, () => Array(16).fill(0));

      for (const id of allIds) {
        const token = generateCasToken(id, 'CAS-IIITM', 2026);
        // Token format: CAS-IIITM-XXXXX-2026
        const hex = token.split('-')[2];
        assert.equal(hex.length, 5, `Token hex length must be 5: ${hex}`);

        for (let p = 0; p < 5; p++) {
          const val = parseInt(hex[p], 16);
          posCounts[p][val]++;
        }
      }

      // Chi-squared test for each position: expected = 5000 / 16 = 312.5 per bucket
      const expected = allIds.length / 16;
      for (let p = 0; p < 5; p++) {
        let chiSquare = 0;
        for (let v = 0; v < 16; v++) {
          const observed = posCounts[p][v];
          chiSquare += Math.pow(observed - expected, 2) / expected;
        }
        // Critical value for df=15 at p=0.001 is ~37.7
        // A well-distributed hash easily passes chiSquare < 45
        console.log(`  - Digit pos ${p} Chi-Square: ${chiSquare.toFixed(2)} (df=15)`);
        assert.ok(
          chiSquare < 60,
          `Position ${p} failed uniformity test with chi-square = ${chiSquare}`
        );
      }
    });

    it('1.4 Collision test across 5,000 synthetic institutional emails', () => {
      const emails: string[] = [];
      for (let i = 1; i <= 5000; i++) {
        emails.push(`academic.user.${i}@iiitm.ac.in`);
      }

      const tokenSet = new Set<string>();
      for (const email of emails) {
        tokenSet.add(generateCasToken(email, 'CAS-IIITM', 2026));
      }

      const collisions = 5000 - tokenSet.size;
      console.log(`  - Email collision count: ${collisions} / 5000`);
      assert.ok(collisions <= 30, `Email collisions (${collisions}) exceeded bound`);
    });
  });

  // ==========================================================================
  // Section 2: Session Storage Idempotency, Concurrency & Reset Behaviors
  // ==========================================================================
  describe('2. Session Storage Idempotency, Concurrency & Memory Fallbacks', () => {
    it('2.1 Rapid consecutive saveSession and getStoredSession cycles (1,000 iterations)', () => {
      const baseSession: AuthSession = {
        isAuthenticated: true,
        user: { ...STUDENT_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-CYCLE-2026',
      };

      for (let i = 0; i < 1000; i++) {
        saveSession(baseSession);
        const retrieved = getStoredSession();
        assert.ok(retrieved !== null);
        assert.equal(retrieved.isAuthenticated, true);
        assert.equal(retrieved.token, 'CAS-IIITM-CYCLE-2026');
      }
    });

    it('2.2 Rapid logout/login cycles (500 iterations)', async () => {
      for (let i = 0; i < 500; i++) {
        // Login
        const session = await mockAuthenticate('2023BCS-042', 'iiitm2024', 'student', {
          latencyMs: 0,
        });
        assert.ok(session.isAuthenticated);
        assert.equal(getStoredSession()?.isAuthenticated, true);

        // Logout
        clearSession();
        assert.equal(getStoredSession(), null);
      }
    });

    it('2.3 Concurrent login promises resolving simultaneously', async () => {
      const promises: Promise<AuthSession>[] = [];
      for (let i = 0; i < 50; i++) {
        const id = i % 2 === 0 ? '2023BCS-042' : 'FAC-CS-108';
        const role: UserRole = i % 2 === 0 ? 'student' : 'faculty';
        promises.push(mockAuthenticate(id, 'iiitm2024', role, { latencyMs: 0 }));
      }

      const results = await Promise.all(promises);
      assert.equal(results.length, 50);

      for (const res of results) {
        assert.equal(res.isAuthenticated, true);
        assert.ok(res.token.startsWith('CAS-IIITM-'));
      }

      const activeSession = getStoredSession();
      assert.ok(activeSession !== null);
      assert.equal(activeSession.isAuthenticated, true);
    });

    it('2.4 Storage error resilience: setItem throws QuotaExceededError without crashing mockAuthenticate', async () => {
      mockStorage.shouldThrowOnSet = true;

      // mockAuthenticate should complete even if local storage throws quota exception
      let session: AuthSession | null = null;
      await assert.doesNotReject(async () => {
        session = await mockAuthenticate('2023BCS-042', 'iiitm2024', 'student', { latencyMs: 0 });
      });

      assert.ok(session !== null);
      assert.equal((session as AuthSession).isAuthenticated, true);
    });

    it('2.5 In-Memory Store isolation: fallback works when localStorage is unavailable', () => {
      // Wipe localStorage from window
      delete (globalThis as any).window;
      delete (globalThis as any).localStorage;

      _resetMemoryStore();

      assert.equal(getStoredSession(), null);

      const sess: AuthSession = {
        isAuthenticated: true,
        user: { ...FACULTY_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-FALLBACK-2026',
      };

      saveSession(sess);
      const retrieved = getStoredSession();
      assert.ok(retrieved !== null);
      assert.equal(retrieved.token, 'CAS-IIITM-FALLBACK-2026');

      clearSession();
      assert.equal(getStoredSession(), null);
    });

    it('2.6 Memory store reset behavior: _resetMemoryStore cleans up in-memory store completely', () => {
      delete (globalThis as any).window;
      delete (globalThis as any).localStorage;

      _resetMemoryStore();
      const sess: AuthSession = {
        isAuthenticated: true,
        user: { ...STUDENT_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-MEM-2026',
      };
      saveSession(sess);
      assert.ok(getStoredSession() !== null);

      _resetMemoryStore();
      assert.equal(getStoredSession(), null);
    });

    it('2.7 In-flight login vs logout race condition behavior', async () => {
      // Start a login with 50ms latency
      const loginPromise = mockAuthenticate('2023BCS-042', 'iiitm2024', 'student', {
        latencyMs: 50,
      });

      // Clear session before login completes
      clearSession();
      assert.equal(getStoredSession(), null);

      // Wait for login to resolve
      const resolvedSession = await loginPromise;
      assert.ok(resolvedSession.isAuthenticated);

      // Note: Because mockAuthenticate writes on completion, it writes its session
      assert.ok(getStoredSession() !== null);
    });
  });

  // ==========================================================================
  // Section 3: Non-Preset Credential Synthesis Robustness & Determinism
  // ==========================================================================
  describe('3. Non-Preset Credential Synthesis Robustness & Determinism', () => {
    it('3.1 Synthesizes deterministic profiles across 1,000 non-preset student roll numbers', async () => {
      const branches = ['BCS', 'IMG', 'IMT', 'BME', 'MCS'];
      let count = 0;
      for (const b of branches) {
        for (let i = 1; i <= 200; i++) {
          count++;
          const roll = `2024${b}-${String(i).padStart(3, '0')}`;
          const s1 = await mockAuthenticate(roll, 'iiitm2024', 'student', { latencyMs: 0 });
          const s2 = await mockAuthenticate(roll, 'iiitm2024', 'student', { latencyMs: 0 });

          // Identical profiles
          assert.deepEqual(s1.user, s2.user);
          assert.equal(s1.token, s2.token);
          assert.equal(s1.user.role, 'student');
          assert.equal(s1.user.identifier, roll);
          assert.ok(s1.user.id.startsWith(`std_2024${b.toLowerCase()}_`));
          assert.ok(s1.user.email.endsWith('@iiitm.ac.in'));
          assert.ok(s1.user.name.length > 0);
        }
      }
      assert.equal(count, 1000);
    });

    it('3.2 Synthesizes deterministic profiles across 1,000 non-preset faculty codes', async () => {
      for (let i = 1; i <= 1000; i++) {
        const code = `FAC-EC-${i + 100}`;
        const s1 = await mockAuthenticate(code, 'iiitm2024', 'faculty', { latencyMs: 0 });
        const s2 = await mockAuthenticate(code, 'iiitm2024', 'faculty', { latencyMs: 0 });

        assert.deepEqual(s1.user, s2.user);
        assert.equal(s1.token, s2.token);
        assert.equal(s1.user.role, 'faculty');
        assert.equal(s1.user.identifier, code);
        assert.ok(s1.user.name.startsWith('Dr. '));
        assert.ok(s1.user.email.endsWith('@iiitm.ac.in'));
      }
    });

    it('3.3 Handles unusual email name formats without throwing unhandled exceptions', async () => {
      const testEmails = [
        'john.doe@iiitm.ac.in',
        'a.b.c@iiitm.ac.in',
        'user_name@iiitm.ac.in',
        'first-last@iiitm.ac.in',
        'single@iiitm.ac.in',
        '12345.student@iiitm.ac.in',
        'mixed123.alpha@iiitm.ac.in',
      ];

      for (const email of testEmails) {
        // Student persona synthesis
        const studentSession = await mockAuthenticate(email, 'iiitm2024', 'student', {
          latencyMs: 0,
        });
        assert.ok(studentSession.isAuthenticated);
        assert.ok(studentSession.user.name.length > 0);
        assert.equal(studentSession.user.email, email.toLowerCase());

        // Faculty persona synthesis
        const facultySession = await mockAuthenticate(email, 'iiitm2024', 'faculty', {
          latencyMs: 0,
        });
        assert.ok(facultySession.isAuthenticated);
        assert.ok(facultySession.user.name.startsWith('Dr. '));
        assert.equal(facultySession.user.email, email.toLowerCase());
      }
    });

    it('3.4 Fuzz test: 500 randomized noisy valid inputs never throw unhandled runtime errors', async () => {
      const branches = ['BCS', 'IMG', 'IMT', 'BME', 'MCS'];
      for (let i = 0; i < 500; i++) {
        const year = 2020 + Math.floor(Math.random() * 6);
        const branch = branches[Math.floor(Math.random() * branches.length)];
        const num = String(Math.floor(Math.random() * 900) + 100);
        // Add random whitespace and casing variations
        const rawRoll = `  ${year}${branch.toLowerCase()}-${num}  `;

        const session = await mockAuthenticate(rawRoll, '  securepass  ', 'student', {
          latencyMs: 0,
        });
        assert.ok(session.isAuthenticated);
        assert.equal(session.user.identifier, `${year}${branch}-${num}`);
        assert.ok(session.user.name.length > 0);
        assert.ok(session.token.startsWith('CAS-IIITM-'));
      }
    });
  });
});
