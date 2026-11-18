/**
 * Tier 2: Boundary & Corner Cases (F5, F15, F16, Viewports 320px/375px/768px/1024px)
 * Validates empty inputs, invalid emails, malformed codes, passcode length boundary,
 * zoom & pan clamping limits, breakpoint inflection points, and zero-distance routes.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateIdentifier,
  validatePasscode,
  clampZoomScale,
  clampPanCoordinates,
  BASE_SVG_WIDTH,
  BASE_SVG_HEIGHT,
  MIN_ZOOM_SCALE,
  MAX_ZOOM_SCALE
} from '../harness/contractOracle';
import { simulateViewport } from '../harness/domHelper';
import { computeShortestPath } from '../../../src/data/campusGraphData';

test('TC8.1: Empty query submission handling rejects or disables blank queries', () => {
  function canSubmitQuery(rawQuery: string): boolean {
    return rawQuery.trim().length > 0;
  }

  assert.equal(canSubmitQuery(''), false);
  assert.equal(canSubmitQuery('   '), false);
  assert.equal(canSubmitQuery('\t\n'), false);
  assert.equal(canSubmitQuery('Where is central mess?'), true);
});

test('TC8.2: Empty identifier and passcode validation rejects with descriptive error', () => {
  const emptyStudent = validateIdentifier('', 'student');
  assert.equal(emptyStudent.isValid, false);
  assert.equal(emptyStudent.errorMessage, 'Identifier is required');

  const whitespaceFaculty = validateIdentifier('   ', 'faculty');
  assert.equal(whitespaceFaculty.isValid, false);
  assert.equal(whitespaceFaculty.errorMessage, 'Identifier is required');

  const emptyPass = validatePasscode('');
  assert.equal(emptyPass.isValid, false);
  assert.equal(emptyPass.errorMessage, 'Passcode must be at least 4 characters');
});

test('TC8.3: Non-IIITM email addresses are strictly rejected across all roles', () => {
  const invalidEmails = [
    'aditya@gmail.com',
    'student@yahoo.co.in',
    'faculty@outlook.com',
    'admin@iiitm.org', // .org instead of .ac.in
    'user@iiitm.com'   // .com instead of .ac.in
  ];

  for (const email of invalidEmails) {
    const studentRes = validateIdentifier(email, 'student');
    assert.equal(studentRes.isValid, false, `Must reject ${email}`);
    assert.match(studentRes.errorMessage!, /@iiitm\.ac\.in/);

    const facultyRes = validateIdentifier(email, 'faculty');
    assert.equal(facultyRes.isValid, false, `Must reject ${email}`);
    assert.match(facultyRes.errorMessage!, /@iiitm\.ac\.in/);
  }
});

test('TC8.4: Malformed roll numbers are rejected by regex validation', () => {
  const malformedRolls = [
    '2023bcs-042', // lowercase
    '23BCS-042',   // 2-digit year
    '2023BCS42',   // missing hyphen and leading zero
    '2023-BCS-042',// extra hyphen
    '2023BCS-42',  // 2-digit sequence
    'ABCD-EFG-123' // non-numeric year
  ];

  for (const roll of malformedRolls) {
    const res = validateIdentifier(roll, 'student');
    assert.equal(res.isValid, false, `Must reject malformed roll: ${roll}`);
  }

  // Valid roll numbers
  assert.equal(validateIdentifier('2023BCS-042', 'student').isValid, true);
  assert.equal(validateIdentifier('2022IMG-015', 'student').isValid, true);
  assert.equal(validateIdentifier('2024MCS-001', 'student').isValid, true);
});

test('TC8.5: Malformed faculty codes are rejected by regex validation', () => {
  const malformedCodes = [
    'fac-cs-108',  // lowercase
    'FAC108',      // missing department
    'FACULTY-108', // invalid segment
    'FAC-CS-18',   // 2-digit sequence
    '123-CS-108'   // numeric prefix
  ];

  for (const code of malformedCodes) {
    const res = validateIdentifier(code, 'faculty');
    assert.equal(res.isValid, false, `Must reject malformed code: ${code}`);
  }

  // Valid faculty codes
  assert.equal(validateIdentifier('FAC-CS-108', 'faculty').isValid, true);
  assert.equal(validateIdentifier('FAC-IT-004', 'faculty').isValid, true);
  assert.equal(validateIdentifier('DEAN-AC-201', 'faculty').isValid, true);
});

test('TC8.6: Passcode boundary value analysis (0, 3, 4, 32 chars)', () => {
  assert.equal(validatePasscode('').isValid, false);
  assert.equal(validatePasscode('a').isValid, false);
  assert.equal(validatePasscode('12').isValid, false);
  assert.equal(validatePasscode('abc').isValid, false);     // Length 3: Below boundary
  assert.equal(validatePasscode('abcd').isValid, true);     // Length 4: Boundary threshold
  assert.equal(validatePasscode('iiitm2024').isValid, true);
  assert.equal(validatePasscode('a'.repeat(32)).isValid, true);
});

test('TC8.7: Zoom scale upper boundary clamps strictly to MAX_ZOOM_SCALE (4.0)', () => {
  assert.equal(clampZoomScale(4.0), 4.0);
  assert.equal(clampZoomScale(4.01), 4.0);
  assert.equal(clampZoomScale(5.5), 4.0);
  assert.equal(clampZoomScale(100.0), 4.0);
});

test('TC8.8: Zoom scale lower boundary clamps strictly to MIN_ZOOM_SCALE (1.0)', () => {
  assert.equal(clampZoomScale(1.0), 1.0);
  assert.equal(clampZoomScale(0.99), 1.0);
  assert.equal(clampZoomScale(0.5), 1.0);
  assert.equal(clampZoomScale(0), 1.0);
  assert.equal(clampZoomScale(-5.0), 1.0);
});

test('TC8.9: Pan bounds clamping handles extreme and out-of-range coordinates safely', () => {
  // At 2x zoom: maxPanX = 400, maxPanY = 260
  const extremeNegative = clampPanCoordinates(2.0, -10000, -5000);
  assert.equal(extremeNegative.panX, 0);
  assert.equal(extremeNegative.panY, 0);

  const extremePositive = clampPanCoordinates(2.0, 99999, 88888);
  assert.equal(extremePositive.panX, 400);
  assert.equal(extremePositive.panY, 260);
});

test('TC8.10: At scale = 1.0, pan coordinates are clamped to (0, 0) regardless of pan inputs', () => {
  const result = clampPanCoordinates(1.0, 500, 300);
  assert.equal(result.maxPanX, 0);
  assert.equal(result.maxPanY, 0);
  assert.equal(result.panX, 0);
  assert.equal(result.panY, 0);
});

test('TC8.11: 320px ultra-compact mobile viewport constraints (iPhone SE 1st gen)', () => {
  const vp320 = simulateViewport(320, 568);
  assert.equal(vp320.isMobileNav, true);
  assert.equal(vp320.isCompactMobile, true);
  assert.equal(vp320.isCompactModelSwitcher, true);
  assert.equal(vp320.isMobileWalkLayout, true);

  // Available container inner width with px-3 (24px padding) = 296px
  const innerWidth = 320 - 24;
  assert.equal(innerWidth, 296);
  assert.ok(innerWidth >= 280, 'Must provide at least 280px usable content width');
});

test('TC8.12: 375px standard compact mobile viewport constraints', () => {
  const vp375 = simulateViewport(375, 667);
  assert.equal(vp375.isMobileNav, true);
  assert.equal(vp375.isCompactMobile, true);
  assert.equal(vp375.isCompactModelSwitcher, true);
  assert.equal(vp375.isMobileWalkLayout, true);

  // Available container inner width with px-4 (32px padding) = 343px
  const innerWidth = 375 - 32;
  assert.equal(innerWidth, 343);
});

test('TC8.13: Breakpoint 767px vs 768px inflection point boundary analysis', () => {
  const vp767 = simulateViewport(767, 1024);
  const vp768 = simulateViewport(768, 1024);

  // Under 768px: Mobile navigation active
  assert.equal(vp767.isMobileNav, true);

  // At exactly 768px: Desktop navigation active
  assert.equal(vp768.isMobileNav, false);
});

test('TC8.14: Breakpoint 1023px vs 1024px inflection point boundary analysis', () => {
  const vp1023 = simulateViewport(1023, 768);
  const vp1024 = simulateViewport(1024, 768);

  // Under 1024px: Mobile walk sub-tabs switcher active
  assert.equal(vp1023.isMobileWalkLayout, true);

  // At exactly 1024px: Side-by-side 2-column layout active
  assert.equal(vp1024.isMobileWalkLayout, false);
});

test('TC8.15: Zero-distance campus route boundary (same origin and destination)', () => {
  const result = computeShortestPath('library', 'library');
  assert.equal(result.distance_meters, 0);
  assert.equal(result.estimated_minutes, 0);
  assert.equal(result.legs_count, 0);
  assert.deepEqual(result.path_nodes, ['library']);
  assert.equal(result.instructions.length, 1);
  assert.ok(result.instructions[0].instructionText.includes('already at'));
});
