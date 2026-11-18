/**
 * Tier 1: Feature Coverage — Authentication & Session Subsystem (F1, F2)
 * Validates UserPersona, AuthSession contracts, mock authentication,
 * token generation, and localStorage session lifecycle.
 */

import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setupMockStorage } from '../harness/domHelper';
import {
  getAuthService,
  STUDENT_PRESET,
  FACULTY_PRESET,
  AUTH_STORAGE_KEY
} from '../harness/contractOracle';
import type { AuthSession, UserPersona } from '../harness/types';

beforeEach(() => {
  setupMockStorage();
});

test('TC1.1: UserPersona data contract adheres strictly to PROJECT.md interface', async () => {
  const student: UserPersona = { ...STUDENT_PRESET };
  assert.equal(typeof student.id, 'string');
  assert.equal(typeof student.name, 'string');
  assert.equal(student.role, 'student');
  assert.match(student.identifier, /^\d{4}[A-Z]{3}-\d{3}$/);
  assert.match(student.email, /^[a-zA-Z0-9._%+-]+@iiitm\.ac\.in$/);
  assert.equal(typeof student.department, 'string');
  assert.equal(typeof student.hostelOrOffice, 'string');
  assert.equal(typeof student.programOrDesignation, 'string');

  const faculty: UserPersona = { ...FACULTY_PRESET };
  assert.equal(faculty.role, 'faculty');
  assert.match(faculty.identifier, /^[A-Z]{3,4}-[A-Z]{2,4}-\d{3}$/);
  assert.match(faculty.email, /^[a-zA-Z0-9._%+-]+@iiitm\.ac\.in$/);
});

test('TC1.2: mockAuthenticate successfully authenticates student via roll number', async () => {
  const authService = await getAuthService();
  const session = await authService.mockAuthenticate('2023BCS-042', 'iiitm2024', 'student');

  assert.equal(session.isAuthenticated, true);
  assert.equal(session.user.role, 'student');
  assert.equal(session.user.identifier, '2023BCS-042');
  assert.equal(session.user.name, 'Aditya Sharma');
  assert.ok(session.token.startsWith('CAS-IIITM-'));
  assert.ok(!isNaN(Date.parse(session.loginTimestamp)));
});

test('TC1.3: mockAuthenticate successfully authenticates faculty via faculty code', async () => {
  const authService = await getAuthService();
  const session = await authService.mockAuthenticate('FAC-CS-108', 'iiitm2024', 'faculty');

  assert.equal(session.isAuthenticated, true);
  assert.equal(session.user.role, 'faculty');
  assert.equal(session.user.identifier, 'FAC-CS-108');
  assert.equal(session.user.name, 'Dr. K. V. Sharma');
  assert.ok(session.token.startsWith('CAS-IIITM-'));
});

test('TC1.4: mockAuthenticate accepts institutional email and binds user persona', async () => {
  const authService = await getAuthService();
  const session = await authService.mockAuthenticate('aditya.bcs23@iiitm.ac.in', 'pass123', 'student');

  assert.equal(session.isAuthenticated, true);
  assert.equal(session.user.email, 'aditya.bcs23@iiitm.ac.in');
  assert.equal(session.user.role, 'student');
});

test('TC1.5: Session lifecycle: saveSession, getStoredSession, and clearSession persist state', async () => {
  const authService = await getAuthService();
  assert.equal(authService.getStoredSession(), null);

  const mockSession: AuthSession = {
    isAuthenticated: true,
    user: { ...STUDENT_PRESET },
    loginTimestamp: new Date().toISOString(),
    token: 'CAS-IIITM-TEST-2026'
  };

  authService.saveSession(mockSession);
  const stored = authService.getStoredSession();
  assert.ok(stored);
  assert.equal(stored.isAuthenticated, true);
  assert.equal(stored.user.identifier, '2023BCS-042');
  assert.equal(stored.token, 'CAS-IIITM-TEST-2026');

  authService.clearSession();
  assert.equal(authService.getStoredSession(), null);
  assert.equal(globalThis.localStorage.getItem(AUTH_STORAGE_KEY), null);
});

test('TC1.6: getStoredSession handles corrupt JSON or invalid session object gracefully', async () => {
  const authService = await getAuthService();
  globalThis.localStorage.setItem(AUTH_STORAGE_KEY, '{ invalid_json ');
  assert.equal(authService.getStoredSession(), null);

  globalThis.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ wrongKey: 'missing auth fields' }));
  assert.equal(authService.getStoredSession(), null);
});
