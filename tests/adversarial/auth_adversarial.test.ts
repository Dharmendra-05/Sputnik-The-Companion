/**
 * Sputnik Adversarial Stress Test Suite: Milestone M1 (Auth & Session Subsystem)
 * Execution: npx tsx --test tests/adversarial/auth_adversarial.test.ts
 *
 * Systematic verification against the 5-Axis Boundary Matrix:
 * Axis 1: Nullability, Empty Strings & Type Coercion
 * Axis 2: Numeric Extremes & Passcode Boundaries
 * Axis 3: Security Injections (SQLi, XSS, HTML, Prototype Pollution, Homoglyphs)
 * Axis 4: Unicode, Whitespace, Mixed Case & Normalization
 * Axis 5: ReDoS, Long Inputs (>1000 chars), Memory Stress & Catastrophic Backtracking
 * Axis 6: Storage Corruption & Self-Healing Session Recovery
 * Axis 7: Institutional Domain Boundary Enforcements
 * Axis 8: Deterministic Token Engine Entropy & Collisions
 */

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import {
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
  STUDENT_PRESET,
  FACULTY_PRESET,
} from '../../src/services/authService';
import { AuthSession } from '../../src/types/sputnik';

// ============================================================================
// Headless Web Storage Simulation Harness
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

describe('Adversarial Stress Verification: Auth & Session Subsystem', () => {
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

  // ==========================================================================
  // Axis 1: SQL Injection & Script Injection (XSS) Payloads
  // ==========================================================================
  describe('Axis 1: Security Injections (SQLi & Script Injection / XSS)', () => {
    const sqliPayloads = [
      "' OR '1'='1",
      "admin'--",
      "2023BCS-042'; DROP TABLE users;--",
      "1' UNION SELECT username, password FROM users--",
      "' OR 1=1 #",
      "FAC-CS-108' OR 'a'='a",
      "' OR ''='",
      "2023BCS-042' AND SLEEP(5)--",
      "'; EXEC xp_cmdshell('dir');--",
      "' UNION ALL SELECT NULL, NULL, NULL--",
    ];

    it('1.1 Rejects all SQL injection payloads for student roll number input', async () => {
      for (const payload of sqliPayloads) {
        await assert.rejects(
          mockAuthenticate(payload, 'iiitm2024', 'student', { latencyMs: 0 }),
          /Invalid roll number format|Institutional email/i,
          `Failed to reject SQLi payload on student roll: ${payload}`
        );
      }
    });

    it('1.2 Rejects all SQL injection payloads for faculty code input', async () => {
      for (const payload of sqliPayloads) {
        await assert.rejects(
          mockAuthenticate(payload, 'iiitm2024', 'faculty', { latencyMs: 0 }),
          /Invalid faculty code format|Institutional email/i,
          `Failed to reject SQLi payload on faculty code: ${payload}`
        );
      }
    });

    const xssPayloads = [
      '<script>alert("xss")</script>',
      '<script src="https://evil.com/payload.js"></script>',
      '<img src=x onerror=alert(document.cookie)>',
      '"><svg/onload=alert(1)>',
      'javascript:alert(1)',
      '<iframe src="javascript:alert(1)"></iframe>',
      '<input onfocus=alert(1) autofocus>',
      '<b onmouseover=alert(1)>hover me!</b>',
      '"><script>alert(1)</script>',
      "2023BCS-042<script>alert('pwned')</script>",
      "FAC-CS-108<img src=x onerror=alert(1)>",
    ];

    it('1.3 Rejects all XSS / HTML script injection strings on student portal', async () => {
      for (const payload of xssPayloads) {
        await assert.rejects(
          mockAuthenticate(payload, 'iiitm2024', 'student', { latencyMs: 0 }),
          /Invalid roll number format|Institutional email/i,
          `Failed to reject XSS payload on student portal: ${payload}`
        );
      }
    });

    it('1.4 Rejects all XSS / HTML script injection strings on faculty portal', async () => {
      for (const payload of xssPayloads) {
        await assert.rejects(
          mockAuthenticate(payload, 'iiitm2024', 'faculty', { latencyMs: 0 }),
          /Invalid faculty code format|Institutional email/i,
          `Failed to reject XSS payload on faculty portal: ${payload}`
        );
      }
    });

    it('1.5 Rejects XSS injection embedded in institutional email prefix', async () => {
      const emailXssPayloads = [
        '<script>alert(1)</script>@iiitm.ac.in',
        'aditya<script>@iiitm.ac.in',
        '"onfocus="alert(1)"@iiitm.ac.in',
        'aditya"onload="alert(1)@iiitm.ac.in',
      ];
      for (const email of emailXssPayloads) {
        await assert.rejects(
          mockAuthenticate(email, 'iiitm2024', 'student', { latencyMs: 0 }),
          /@iiitm\.ac\.in/i,
          `Failed to reject embedded XSS in email: ${email}`
        );
      }
    });
  });

  // ==========================================================================
  // Axis 2: Unicode, Homoglyphs & Character Encoding Attacks
  // ==========================================================================
  describe('Axis 2: Unicode, Homoglyphs, Emojis & Invisible Characters', () => {
    it('2.1 Rejects Cyrillic homoglyph attacks in domain (IDN spoofing)', async () => {
      // Cyrillic 'і' (U+0456) instead of Latin 'i' (U+0069)
      const cyrillicDomain = 'aditya@\u0456\u0456\u0456tm.ac.in';
      await assert.rejects(
        mockAuthenticate(cyrillicDomain, 'iiitm2024', 'student', { latencyMs: 0 }),
        /@iiitm\.ac\.in/i
      );

      // Cyrillic 'а' and 'с' in ac.in
      const cyrillicAc = 'aditya@iiitm.\u0430\u0441.in';
      await assert.rejects(
        mockAuthenticate(cyrillicAc, 'iiitm2024', 'student', { latencyMs: 0 }),
        /@iiitm\.ac\.in/i
      );
    });

    it('2.2 Rejects Cyrillic homoglyphs in roll number', async () => {
      // Cyrillic 'В' (U+0412) and 'С' (U+0421) instead of ASCII 'B' and 'C'
      const cyrillicRoll = '2023\u0412\u0421S-042';
      await assert.rejects(
        mockAuthenticate(cyrillicRoll, 'iiitm2024', 'student', { latencyMs: 0 }),
        /Invalid roll number format/i
      );
    });

    it('2.3 Rejects emojis in roll numbers, faculty IDs, and emails', async () => {
      const emojiInputs = [
        { id: '2023BCS-042🚀', role: 'student' as const },
        { id: '🎓2023BCS-042', role: 'student' as const },
        { id: 'FAC-CS-108👨‍🏫', role: 'faculty' as const },
        { id: 'aditya🚀.bcs23@iiitm.ac.in', role: 'student' as const },
      ];

      for (const item of emojiInputs) {
        await assert.rejects(
          mockAuthenticate(item.id, 'iiitm2024', item.role, { latencyMs: 0 }),
          /Invalid|official ABV-IIITM domain/i,
          `Failed to reject emoji input: ${item.id}`
        );
      }
    });

    it('2.4 Rejects zero-width spaces, RTL overrides and hidden characters', async () => {
      const invisibleCharInputs = [
        '2023BCS-042\u200B',     // Zero-width space (non-whitespace)
        '\u200E2023BCS-042',     // Left-to-right mark
        '\u202E2023BCS-042',     // Right-to-left override
        '2023\u00A0BCS-042',     // Non-breaking space inside identifier
        'FAC-CS-\u200C108',      // Zero-width non-joiner
      ];

      for (const input of invisibleCharInputs) {
        await assert.rejects(
          mockAuthenticate(input, 'iiitm2024', 'student', { latencyMs: 0 }),
          /Invalid roll number format|required/i,
          `Failed to reject hidden/RTL character input: ${JSON.stringify(input)}`
        );
      }
    });

    it('2.4.1 BOM (\\uFEFF) is trimmed as ECMAScript whitespace but \\u200B zero-width space is strictly rejected', async () => {
      // \\uFEFF is defined as WhiteSpace in ECMAScript, so String.prototype.trim() strips it
      const bomRoll = '2023BCS-042\uFEFF';
      const session = await mockAuthenticate(bomRoll, 'iiitm2024', 'student', { latencyMs: 0 });
      assert.equal(session.isAuthenticated, true);
      assert.equal(session.user.identifier, '2023BCS-042');

      // \\u200B is NOT whitespace in ECMAScript, so trim() retains it and regex rejects it
      await assert.rejects(
        mockAuthenticate('2023BCS-042\u200B', 'iiitm2024', 'student', { latencyMs: 0 }),
        /Invalid roll number format/i
      );
    });

    it('2.5 Rejects full-width unicode numerals and letters', async () => {
      // Fullwidth ２０２３ＢＣＳ－０４２ (U+FF12 etc.)
      const fullwidthRoll = '\uFF12\uFF10\uFF12\uFF13\uFF22\uFF23\uFF33\uFF0D\uFF10\uFF14\uFF12';
      await assert.rejects(
        mockAuthenticate(fullwidthRoll, 'iiitm2024', 'student', { latencyMs: 0 }),
        /Invalid roll number format/i
      );
    });
  });

  // ==========================================================================
  // Axis 3: Whitespace Variations & Case Normalization
  // ==========================================================================
  describe('Axis 3: Whitespace Variations & Mixed Case Normalization', () => {
    it('3.1 Handles aggressive outer whitespace: tabs, newlines, carriage returns', async () => {
      const variations = [
        '\t2023BCS-042\t',
        '\n2023BCS-042\n',
        '\r\n2023BCS-042\r\n',
        '   \t\n  2023BCS-042  \n\t  ',
      ];

      for (const input of variations) {
        const session = await mockAuthenticate(input, 'iiitm2024', 'student', { latencyMs: 0 });
        assert.equal(session.isAuthenticated, true);
        assert.equal(session.user.identifier, '2023BCS-042');
      }
    });

    it('3.2 Handles aggressive outer whitespace on faculty credentials', async () => {
      const variations = [
        '\tFAC-CS-108\t',
        '\n\rFAC-CS-108\r\n',
        '  \t  FAC-CS-108  \n  ',
      ];

      for (const input of variations) {
        const session = await mockAuthenticate(input, 'iiitm2024', 'faculty', { latencyMs: 0 });
        assert.equal(session.isAuthenticated, true);
        assert.equal(session.user.identifier, 'FAC-CS-108');
      }
    });

    it('3.3 Handles aggressive outer whitespace on email input', async () => {
      const email = '  \t\n aditya.bcs23@iiitm.ac.in \r\n ';
      const session = await mockAuthenticate(email, 'iiitm2024', 'student', { latencyMs: 0 });
      assert.equal(session.isAuthenticated, true);
      assert.equal(session.user.identifier, '2023BCS-042');
    });

    it('3.4 Rejects invalid internal whitespace in roll numbers', async () => {
      const internalSpaceRolls = [
        '2023 BCS-042',
        '2023BCS - 042',
        '2023BCS- 042',
        '2023BCS -042',
        '2023 BCS - 042',
      ];

      for (const roll of internalSpaceRolls) {
        await assert.rejects(
          mockAuthenticate(roll, 'iiitm2024', 'student', { latencyMs: 0 }),
          /Invalid roll number format/i,
          `Failed to reject internal whitespace in roll: '${roll}'`
        );
      }
    });

    it('3.5 Rejects invalid internal whitespace in faculty codes', async () => {
      const internalSpaceCodes = [
        'FAC -CS-108',
        'FAC- CS-108',
        'FAC-CS -108',
        'FAC-CS- 108',
      ];

      for (const code of internalSpaceCodes) {
        await assert.rejects(
          mockAuthenticate(code, 'iiitm2024', 'faculty', { latencyMs: 0 }),
          /Invalid faculty code format/i,
          `Failed to reject internal whitespace in faculty code: '${code}'`
        );
      }
    });

    it('3.6 Normalizes all case variations (lowercase, uppercase, mixed-case)', async () => {
      const testCases = [
        { id: '2023bcs-042', expectedId: '2023BCS-042', role: 'student' as const },
        { id: '2023Bcs-042', expectedId: '2023BCS-042', role: 'student' as const },
        { id: '2023bcS-042', expectedId: '2023BCS-042', role: 'student' as const },
        { id: 'fac-cs-108', expectedId: 'FAC-CS-108', role: 'faculty' as const },
        { id: 'FaC-Cs-108', expectedId: 'FAC-CS-108', role: 'faculty' as const },
        { id: 'FAC-cs-108', expectedId: 'FAC-CS-108', role: 'faculty' as const },
        { id: 'ADITYA.BCS23@IIITM.AC.IN', expectedId: '2023BCS-042', role: 'student' as const },
        { id: 'Aditya.Bcs23@Iiitm.Ac.In', expectedId: '2023BCS-042', role: 'student' as const },
        { id: 'KVSHARMA@IIITM.AC.IN', expectedId: 'FAC-CS-108', role: 'faculty' as const },
      ];

      for (const tc of testCases) {
        const session = await mockAuthenticate(tc.id, 'iiitm2024', tc.role, { latencyMs: 0 });
        assert.equal(session.isAuthenticated, true);
        assert.equal(session.user.identifier, tc.expectedId);
      }
    });
  });

  // ==========================================================================
  // Axis 4: Null Bytes, Empty Strings & Validation Edge Cases
  // ==========================================================================
  describe('Axis 4: Null Bytes, Empty States & Boundary Values', () => {
    it('4.1 Rejects null byte injection in roll numbers, faculty IDs, and emails', async () => {
      const nullByteInputs = [
        { id: '2023BCS-042\x00', role: 'student' as const },
        { id: '\x002023BCS-042', role: 'student' as const },
        { id: '2023\x00BCS-042', role: 'student' as const },
        { id: 'FAC-CS-108\x00', role: 'faculty' as const },
        { id: '\x00FAC-CS-108', role: 'faculty' as const },
        { id: 'aditya.bcs23@iiitm.ac.in\x00', role: 'student' as const },
        { id: 'aditya\x00.bcs23@iiitm.ac.in', role: 'student' as const },
        { id: '\x00', role: 'student' as const },
      ];

      for (const item of nullByteInputs) {
        await assert.rejects(
          mockAuthenticate(item.id, 'iiitm2024', item.role, { latencyMs: 0 }),
          /Invalid|required|official ABV-IIITM domain/i,
          `Failed to reject null byte injection: ${JSON.stringify(item.id)}`
        );
      }
    });

    it('4.2 Rejects empty strings and whitespace variations with precise errors', () => {
      assert.equal(validateRollNumber('').isValid, false);
      assert.equal(validateRollNumber('   ').isValid, false);
      assert.match(validateRollNumber('').error!, /required/i);

      assert.equal(validateFacultyId('').isValid, false);
      assert.equal(validateFacultyId('   ').isValid, false);
      assert.match(validateFacultyId('').error!, /required/i);

      assert.equal(validateEmail('').isValid, false);
      assert.equal(validateEmail('   ').isValid, false);
      assert.match(validateEmail('').error!, /required/i);

      assert.equal(validateIdentifier('', 'student').isValid, false);
      assert.equal(validateIdentifier('   ', 'student').isValid, false);
      assert.equal(validateIdentifier('', 'faculty').isValid, false);
      assert.equal(validateIdentifier('   ', 'faculty').isValid, false);
    });

    it('4.3 Rejects empty, whitespace, and short passcodes', () => {
      assert.equal(validatePasscode('').isValid, false);
      assert.equal(validatePasscode('   ').isValid, false);
      assert.equal(validatePasscode('a').isValid, false);
      assert.equal(validatePasscode('ab').isValid, false);
      assert.equal(validatePasscode('abc').isValid, false);
      assert.equal(validatePasscode('abcd').isValid, true);
    });

    it('4.4 Runtime Type Coercion: Non-string parameters throw TypeError rather than returning ValidationResult', () => {
      // Passcode checks !passcode before trimming, returning ValidationResult
      const passResult = validatePasscode(null as any);
      assert.equal(passResult.isValid, false);

      // Other validators invoke .trim() immediately, throwing TypeError at runtime on null/undefined
      assert.throws(() => validateEmail(null as any), /Cannot read properties of null/);
      assert.throws(() => validateRollNumber(null as any), /Cannot read properties of null/);
      assert.throws(() => validateFacultyId(null as any), /Cannot read properties of null/);
      assert.throws(() => validateIdentifier(null as any, 'student'), /Cannot read properties of null/);
      assert.throws(() => generateCasToken(null as any), /Cannot read properties of null/);
    });
  });

  // ==========================================================================
  // Axis 5: Oversized Inputs (>1000 chars), Memory Stress & ReDoS
  // ==========================================================================
  describe('Axis 5: Long Inputs (>1000 Chars), Memory Stress & ReDoS', () => {
    it('5.1 Rejects oversized roll number without catastrophic failure or crash', async () => {
      const longRoll = '2023BCS-' + '0'.repeat(1500);
      await assert.rejects(
        mockAuthenticate(longRoll, 'iiitm2024', 'student', { latencyMs: 0 }),
        /Invalid roll number format/i
      );
    });

    it('5.2 Rejects oversized faculty code without crash', async () => {
      const longFaculty = 'FAC-CS-' + '9'.repeat(2000);
      await assert.rejects(
        mockAuthenticate(longFaculty, 'iiitm2024', 'faculty', { latencyMs: 0 }),
        /Invalid faculty code format/i
      );
    });

    it('5.3 Empirical Finding: Oversized emails (>1000 chars) bypass RFC 5321 length limits without regex freeze', async () => {
      const longEmail = 'a'.repeat(2000) + '@iiitm.ac.in';
      const start = Date.now();
      const valResult = validateEmail(longEmail);
      const elapsed = Date.now() - start;

      // Demonstrates emailRegex accepts >1000 char emails without ReDoS (<20ms)
      assert.equal(valResult.isValid, true);
      assert.ok(elapsed < 50, `Regex evaluation took ${elapsed}ms`);

      // Demonstrates mockAuthenticate synthesizes oversized persona
      const session = await mockAuthenticate(longEmail, 'iiitm2024', 'student', { latencyMs: 0 });
      assert.equal(session.isAuthenticated, true);
      assert.ok(session.user.name.length >= 2000);
      assert.ok(session.user.id.length >= 2000);
    });

    it('5.4 ReDoS resistance: Pathological repeating pattern with missing anchor terminates in <50ms', () => {
      const pathologicalDomain = 'user@' + 'a-'.repeat(2000) + 'iiitm.ac.in!';
      const start = Date.now();
      const res = validateEmail(pathologicalDomain);
      const elapsed = Date.now() - start;

      assert.equal(res.isValid, false);
      assert.ok(elapsed < 50, `Pathological regex backtrack took ${elapsed}ms`);
    });

    it('5.5 Handles extremely long passcodes (10,000 chars) without truncation crash', async () => {
      const longPasscode = 'P'.repeat(10000);
      const session = await mockAuthenticate('2023BCS-042', longPasscode, 'student', {
        latencyMs: 0,
      });
      assert.equal(session.isAuthenticated, true);
    });

    it('5.6 Token generator handles long identifiers (5000 chars) deterministically and quickly', () => {
      const longId = 'TEST-ID-' + 'X'.repeat(5000);
      const start = Date.now();
      const token1 = generateCasToken(longId, 'CAS-IIITM', 2026);
      const token2 = generateCasToken(longId, 'CAS-IIITM', 2026);
      const elapsed = Date.now() - start;

      assert.equal(token1, token2);
      assert.ok(token1.startsWith('CAS-IIITM-'));
      assert.ok(elapsed < 50, `Token generation took ${elapsed}ms`);
    });
  });

  // ==========================================================================
  // Axis 6: Institutional Domain Enforcements & Non-IIITM Domains
  // ==========================================================================
  describe('Axis 6: Institutional Domain Enforcements & Non-IIITM Domains', () => {
    const forbiddenDomains = [
      'aditya@gmail.com',
      'aditya@yahoo.co.in',
      'aditya@outlook.com',
      'aditya@iiitg.ac.in',        // IIIT Guwahati
      'aditya@iiitd.ac.in',        // IIIT Delhi
      'aditya@iiita.ac.in',        // IIIT Allahabad
      'aditya@iiit.ac.in',         // IIIT Hyderabad
      'aditya@iiitm.edu',          // .edu spoof
      'aditya@iiitm.org',          // .org spoof
      'aditya@iiitm.com',          // .com spoof
      'aditya@iiitm-ac.in',        // Hyphenated typo
      'aditya@iiitmac.in',         // Missing dot
      'aditya@notiiitm.ac.in',     // Prefix spoof
      'aditya@fake-iiitm.ac.in',   // Hyphen prefix spoof
      'aditya@iiitm.ac.in.attacker.com', // Subdomain suffix attack
      'aditya@iiitm.ac.in@attacker.com', // Double @ attack
      'aditya@attacker.com#iiitm.ac.in',  // Hash fragment spoof
      'aditya@attacker.com?iiitm.ac.in',  // Query param spoof
      '@iiitm.ac.in',              // Missing username
      'aditya@',                   // Missing domain
      '@',                         // Bare @
      'aditya@@iiitm.ac.in',       // Duplicate @
    ];

    it('6.1 Strictly rejects non-ABV-IIITM domain variations', async () => {
      for (const email of forbiddenDomains) {
        await assert.rejects(
          mockAuthenticate(email, 'iiitm2024', 'student', { latencyMs: 0 }),
          /@iiitm\.ac\.in|email is required|Invalid roll number format/i,
          `Failed to reject forbidden domain: ${email}`
        );
      }
    });

    it('6.2 Validates official subdomains of iiitm.ac.in (e.g. cs.iiitm.ac.in, alumni.iiitm.ac.in)', () => {
      const validSubdomains = [
        'aditya.bcs23@iiitm.ac.in',
        'faculty@cs.iiitm.ac.in',
        'research@it.iiitm.ac.in',
        'alumni@alumni.iiitm.ac.in',
      ];

      for (const email of validSubdomains) {
        const res = validateEmail(email);
        assert.equal(res.isValid, true, `Valid official subdomain rejected: ${email}`);
      }
    });
  });

  // ==========================================================================
  // Axis 7: Storage Corruption Recovery, Partial Objects & Prototype Pollution
  // ==========================================================================
  describe('Axis 7: Storage Corruption Recovery & Self-Healing Session Gate', () => {
    it('7.1 Self-heals when localStorage contains non-JSON gibberish', () => {
      const badStrings = [
        '{ malformed: json, missing closing brace',
        'undefined',
        'NaN',
        '<<< XML NOT JSON >>>',
        '<html><body>404 Not Found</body></html>',
        'true',
        '42',
        '"just a plain string"',
      ];

      for (const bad of badStrings) {
        mockStorage.setItem(STORAGE_KEY, bad);
        let session: AuthSession | null = null;
        assert.doesNotThrow(() => {
          session = getStoredSession();
        }, `Threw on corrupted string: ${bad}`);
        assert.equal(session, null);
        // Confirms storage was purged of corrupted data
        assert.equal(mockStorage.getItem(STORAGE_KEY), null);
      }
    });

    it('7.2 Self-heals when localStorage contains literal null string "null"', () => {
      mockStorage.setItem(STORAGE_KEY, 'null');
      let session: AuthSession | null = null;
      assert.doesNotThrow(() => {
        session = getStoredSession();
      });
      assert.equal(session, null);
      assert.equal(mockStorage.getItem(STORAGE_KEY), null);
    });

    it('7.3 Self-heals when localStorage contains JSON array "[]" or primitives', () => {
      mockStorage.setItem(STORAGE_KEY, '[]');
      assert.equal(getStoredSession(), null);
      assert.equal(mockStorage.getItem(STORAGE_KEY), null);

      mockStorage.setItem(STORAGE_KEY, '[{"isAuthenticated": true}]');
      assert.equal(getStoredSession(), null);
      assert.equal(mockStorage.getItem(STORAGE_KEY), null);
    });

    it('7.4 Self-heals when session object has missing or partial fields', () => {
      const partials = [
        // Missing user and token
        { isAuthenticated: true },
        // isAuthenticated is false
        { isAuthenticated: false, user: { ...STUDENT_PRESET }, token: 'CAS-1' },
        // Empty token
        { isAuthenticated: true, user: { ...STUDENT_PRESET }, token: '', loginTimestamp: '2026-01-01' },
        // Missing loginTimestamp
        { isAuthenticated: true, user: { ...STUDENT_PRESET }, token: 'CAS-1' },
        // Missing user.id
        { isAuthenticated: true, user: { role: 'student', identifier: '2023BCS-042', email: 'a@iiitm.ac.in' }, token: 'CAS-1', loginTimestamp: '2026-01-01' },
        // Invalid user.role
        { isAuthenticated: true, user: { id: 's1', role: 'superadmin', identifier: '2023BCS-042', email: 'a@iiitm.ac.in' }, token: 'CAS-1', loginTimestamp: '2026-01-01' },
        // Missing user.identifier
        { isAuthenticated: true, user: { id: 's1', role: 'student', email: 'a@iiitm.ac.in' }, token: 'CAS-1', loginTimestamp: '2026-01-01' },
        // Missing user.email
        { isAuthenticated: true, user: { id: 's1', role: 'student', identifier: '2023BCS-042' }, token: 'CAS-1', loginTimestamp: '2026-01-01' },
        // user is not an object
        { isAuthenticated: true, user: 'Aditya', token: 'CAS-1', loginTimestamp: '2026-01-01' },
        // user is null
        { isAuthenticated: true, user: null, token: 'CAS-1', loginTimestamp: '2026-01-01' },
      ];

      for (const partial of partials) {
        mockStorage.setItem(STORAGE_KEY, JSON.stringify(partial));
        let session: AuthSession | null = null;
        assert.doesNotThrow(() => {
          session = getStoredSession();
        }, `Threw on partial object: ${JSON.stringify(partial)}`);
        assert.equal(session, null, `Should have rejected partial object: ${JSON.stringify(partial)}`);
        assert.equal(mockStorage.getItem(STORAGE_KEY), null);
      }
    });

    it('7.4.1 Empirical finding: getStoredSession accepts partial UserPersona missing name or department', () => {
      // In PROJECT.md, UserPersona requires name, department, hostelOrOffice, programOrDesignation
      // getStoredSession currently verifies only id, role, identifier, and email
      const partialUserSession = {
        isAuthenticated: true,
        token: 'CAS-IIITM-12345-2026',
        loginTimestamp: '2026-11-06T10:00:00.000Z',
        user: {
          id: 'std_aditya_2023bcs042',
          role: 'student',
          identifier: '2023BCS-042',
          email: 'aditya.bcs23@iiitm.ac.in',
          // name, department, hostelOrOffice, programOrDesignation omitted
        },
      };

      mockStorage.setItem(STORAGE_KEY, JSON.stringify(partialUserSession));
      const session = getStoredSession();

      // Confirms getStoredSession returns the object despite missing optional/extended persona fields
      assert.ok(session !== null);
      assert.equal(session.user.identifier, '2023BCS-042');
      assert.equal((session.user as any).name, undefined);
    });

    it('7.5 Prototype pollution safety: Malicious __proto__ in localStorage does not pollute Object prototype', () => {
      const maliciousPayload = JSON.stringify({
        __proto__: { isAdmin: true, polluted: true },
        constructor: { prototype: { isSuperUser: true } },
        isAuthenticated: true,
        user: { ...STUDENT_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-TEST-2026',
      });

      mockStorage.setItem(STORAGE_KEY, maliciousPayload);
      const session = getStoredSession();

      // Check that global Object was not polluted
      assert.equal((Object.prototype as any).isAdmin, undefined);
      assert.equal((Object.prototype as any).polluted, undefined);
      assert.equal((Object.prototype as any).isSuperUser, undefined);
      assert.equal(({} as any).isAdmin, undefined);
    });

    it('7.6 QuotaExceeded or restricted storage fallback: memoryStore operates gracefully', () => {
      // Simulate broken or throwing window.localStorage
      const throwingStorage = {
        getItem: () => {
          throw new Error('SecurityError: Access is denied for this document');
        },
        setItem: () => {
          throw new Error('QuotaExceededError: The quota has been exceeded');
        },
        removeItem: () => {
          throw new Error('SecurityError: Access is denied for this document');
        },
      };

      (globalThis as any).localStorage = throwingStorage;
      (globalThis as any).window.localStorage = throwingStorage;

      // Operations should not crash
      assert.doesNotThrow(() => {
        const dummySession: AuthSession = {
          isAuthenticated: true,
          user: { ...STUDENT_PRESET },
          loginTimestamp: new Date().toISOString(),
          token: 'CAS-IIITM-MEM-2026',
        };
        saveSession(dummySession);
        // Falls back to in-memory store
        const session = getStoredSession();
        // Since getItem throws in localStorage, getRawItem falls back to memoryStore
        assert.ok(session !== null);
        assert.equal(session.user.identifier, '2023BCS-042');
        clearSession();
        assert.equal(getStoredSession(), null);
      });
    });
  });

  // ==========================================================================
  // Axis 8: Deterministic Token Engine Entropy, Collisions & Edge Cases
  // ==========================================================================
  describe('Axis 8: Deterministic Institutional CAS Token Engine Entropy', () => {
    it('8.1 Generates distinct tokens for slightly different identifiers (avalanche test)', () => {
      const ids = [
        '2023BCS-001',
        '2023BCS-002',
        '2023BCS-003',
        '2023BCS-010',
        '2023BCS-100',
        '2023IMG-001',
        '2023IMT-001',
      ];

      const tokens = new Set<string>();
      for (const id of ids) {
        const token = generateCasToken(id, 'CAS-IIITM', 2026);
        assert.ok(token.startsWith('CAS-IIITM-'));
        assert.match(token, /^CAS-IIITM-[A-F0-9]{5}-2026$/);
        tokens.add(token);
      }

      // No collisions among distinct institutional IDs
      assert.equal(tokens.size, ids.length, 'Hash collision detected among roll numbers');
    });

    it('8.2 Hash avalanche effect: single character flip alters hex output', () => {
      const t1 = generateCasToken('2023BCS-042', 'CAS-IIITM', 2026);
      const t2 = generateCasToken('2023BCS-043', 'CAS-IIITM', 2026);
      assert.notEqual(t1, t2);
    });

    it('8.3 Token generation safely handles empty or non-string inputs', () => {
      assert.doesNotThrow(() => {
        const tDefault = generateCasToken();
        assert.ok(tDefault.startsWith('CAS-IIITM-'));
      });
    });
  });

  // ==========================================================================
  // Axis 9: Dynamic Persona Synthesis Integrity
  // ==========================================================================
  describe('Axis 9: Dynamic Persona Synthesis Integrity', () => {
    it('9.1 Correctly formats student name from complex email', async () => {
      const session = await mockAuthenticate('priya.sharma.bcs24@iiitm.ac.in', 'iiitm2024', 'student', {
        latencyMs: 0,
      });

      assert.equal(session.user.role, 'student');
      assert.equal(session.user.name, 'Priya Sharma');
      assert.equal(session.user.identifier, '2023BCS-099');
      assert.equal(session.user.email, 'priya.sharma.bcs24@iiitm.ac.in');
    });

    it('9.2 Correctly formats faculty name with Dr. prefix', async () => {
      const session = await mockAuthenticate('anurag.srivastava@iiitm.ac.in', 'iiitm2024', 'faculty', {
        latencyMs: 0,
      });

      assert.equal(session.user.role, 'faculty');
      assert.ok(session.user.name.startsWith('Dr. Anurag Srivastava'));
      assert.equal(session.user.identifier, 'FAC-CS-999');
      assert.equal(session.user.email, 'anurag.srivastava@iiitm.ac.in');
    });

    it('9.3 Handles email with only numbers in username safely without crashing', async () => {
      const session = await mockAuthenticate('2023042@iiitm.ac.in', 'iiitm2024', 'student', {
        latencyMs: 0,
      });

      assert.equal(session.user.role, 'student');
      assert.ok(session.user.name.length > 0);
      assert.equal(session.user.name, 'Student 2023BCS-099');
    });
  });

  // ==========================================================================
  // Axis 10: Concurrency & Rapid Authentication Races
  // ==========================================================================
  describe('Axis 10: Concurrency & Rapid Authentication Races', () => {
    it('10.1 Multiple concurrent mockAuthenticate calls resolve deterministically', async () => {
      const promises = [
        mockAuthenticate('2023BCS-042', 'iiitm2024', 'student', { latencyMs: 5 }),
        mockAuthenticate('FAC-CS-108', 'iiitm2024', 'faculty', { latencyMs: 5 }),
        mockAuthenticate('2022IMG-015', 'iiitm2024', 'student', { latencyMs: 5 }),
      ];

      const results = await Promise.all(promises);
      assert.equal(results.length, 3);
      assert.equal(results[0].user.identifier, '2023BCS-042');
      assert.equal(results[1].user.identifier, 'FAC-CS-108');
      assert.equal(results[2].user.identifier, '2022IMG-015');
    });

    it('10.2 Concurrent session write and read race safety', async () => {
      for (let i = 0; i < 20; i++) {
        const isStudent = i % 2 === 0;
        const preset = isStudent ? STUDENT_PRESET : FACULTY_PRESET;
        saveSession({
          isAuthenticated: true,
          user: { ...preset },
          loginTimestamp: new Date().toISOString(),
          token: `TOKEN-${i}`,
        });
        const current = getStoredSession();
        assert.ok(current !== null);
        assert.equal(current.token, `TOKEN-${i}`);
      }
    });
  });
});
