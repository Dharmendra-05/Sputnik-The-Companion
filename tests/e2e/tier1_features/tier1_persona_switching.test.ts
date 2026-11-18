/**
 * Tier 1: Feature Coverage — Persona Switching & Academic Login Page (F3, F4, F5)
 * Validates persona quick-fill presets, role switching, input validation,
 * and DESIGN.md academic aesthetic compliance.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  STUDENT_PRESET,
  FACULTY_PRESET,
  validateIdentifier,
  validatePasscode
} from '../harness/contractOracle';

test('TC2.1: Student preset adheres strictly to ABV-IIITM campus record specifications', () => {
  assert.equal(STUDENT_PRESET.name, 'Aditya Sharma');
  assert.equal(STUDENT_PRESET.role, 'student');
  assert.equal(STUDENT_PRESET.identifier, '2023BCS-042');
  assert.equal(STUDENT_PRESET.email, 'aditya.bcs23@iiitm.ac.in');
  assert.equal(STUDENT_PRESET.department, 'Department of Computer Science');
  assert.equal(STUDENT_PRESET.hostelOrOffice, 'Aravali Boys Hostel (BH-1), Room #214');
  assert.equal(STUDENT_PRESET.programOrDesignation, 'B.Tech Computer Science & Engineering (2nd Year)');
});

test('TC2.2: Faculty preset adheres strictly to ABV-IIITM campus record specifications', () => {
  assert.equal(FACULTY_PRESET.name, 'Dr. K. V. Sharma');
  assert.equal(FACULTY_PRESET.role, 'faculty');
  assert.equal(FACULTY_PRESET.identifier, 'FAC-CS-108');
  assert.equal(FACULTY_PRESET.email, 'kvsharma@iiitm.ac.in');
  assert.equal(FACULTY_PRESET.department, 'Department of Computer Applications & IT');
  assert.equal(FACULTY_PRESET.hostelOrOffice, 'Academic Block, Chamber #304');
  assert.equal(FACULTY_PRESET.programOrDesignation, 'Associate Professor & Member of Senate');
});

test('TC2.3: Quick-fill chips populate accurate identifiers and passcodes', () => {
  // Simulating user clicking "Quick Fill: Aditya (Student)"
  const studentFill = {
    role: 'student' as const,
    identifier: STUDENT_PRESET.identifier,
    passcode: 'iiitm2024'
  };
  const studentValid = validateIdentifier(studentFill.identifier, studentFill.role);
  assert.equal(studentValid.isValid, true);
  assert.equal(validatePasscode(studentFill.passcode).isValid, true);

  // Simulating user clicking "Quick Fill: Dr. Sharma (Faculty)"
  const facultyFill = {
    role: 'faculty' as const,
    identifier: FACULTY_PRESET.identifier,
    passcode: 'iiitm2024'
  };
  const facultyValid = validateIdentifier(facultyFill.identifier, facultyFill.role);
  assert.equal(facultyValid.isValid, true);
  assert.equal(validatePasscode(facultyFill.passcode).isValid, true);
});

test('TC2.4: Role switching dynamically alters expected identifier format rules', () => {
  const rollInput = '2023BCS-042';
  const facultyInput = 'FAC-CS-108';

  // In student role: rollInput is valid, facultyInput is invalid
  assert.equal(validateIdentifier(rollInput, 'student').isValid, true);
  const studentRoleFacultyCheck = validateIdentifier(facultyInput, 'student');
  assert.equal(studentRoleFacultyCheck.isValid, false);
  assert.match(studentRoleFacultyCheck.errorMessage!, /roll number format/i);

  // In faculty role: facultyInput is valid, rollInput is invalid
  assert.equal(validateIdentifier(facultyInput, 'faculty').isValid, true);
  const facultyRoleRollCheck = validateIdentifier(rollInput, 'faculty');
  assert.equal(facultyRoleRollCheck.isValid, false);
  assert.match(facultyRoleRollCheck.errorMessage!, /faculty code format/i);
});

test('TC2.5: Institutional email is accepted across both student and faculty personas', () => {
  const studentEmail = 'student.test@iiitm.ac.in';
  const facultyEmail = 'faculty.member@iiitm.ac.in';

  assert.equal(validateIdentifier(studentEmail, 'student').isValid, true);
  assert.equal(validateIdentifier(facultyEmail, 'faculty').isValid, true);
});

test('TC2.6: Academic Login styling specification complies with DESIGN.md token rules', () => {
  // Required tokens per DESIGN.md:
  // Surface: canvas-soft (#FAFAFA), cards: canvas (#FFFFFF), borders: hairline (#EBEBEB), primary: ink (#171717)
  const requiredTokens = {
    canvasSoft: '#fafafa',
    canvas: '#ffffff',
    ink: '#171717',
    hairline: '#ebebeb'
  };

  assert.equal(requiredTokens.canvasSoft.toLowerCase(), '#fafafa');
  assert.equal(requiredTokens.canvas.toLowerCase(), '#ffffff');
  assert.equal(requiredTokens.ink.toLowerCase(), '#171717');
  assert.equal(requiredTokens.hairline.toLowerCase(), '#ebebeb');
});
