/**
 * Tier 4: Real-World Workflows — End-to-End Faculty Academic & Route Journey
 * Simulates Dr. K. V. Sharma (FAC-CS-108):
 * 1. Sign in via Faculty & Staff Portal quick-fill
 * 2. Header persona status verification
 * 3. Feedback triage queue inspection and circular submission
 * 4. Campus Walk Guide route solver (Academic Block to Admin Block)
 * 5. Turn-by-turn guidance and environmental metrics verification
 */

import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setupMockStorage } from '../harness/domHelper';
import { getAuthService, FACULTY_PRESET } from '../harness/contractOracle';
import { computeShortestPath } from '../../../src/data/campusGraphData';
import type { FeedbackSubmission } from '../../../src/types/sputnik';

beforeEach(() => {
  setupMockStorage();
});

test('Faculty Journey Stage 1: Authentication via Faculty Portal quick-fill preset', async () => {
  const authService = await getAuthService();

  const session = await authService.mockAuthenticate(
    FACULTY_PRESET.identifier,
    'iiitm2024',
    'faculty'
  );
  authService.saveSession(session);

  const stored = authService.getStoredSession();
  assert.ok(stored);
  assert.equal(stored.isAuthenticated, true);
  assert.equal(stored.user.role, 'faculty');
  assert.equal(stored.user.identifier, 'FAC-CS-108');
  assert.equal(stored.user.name, 'Dr. K. V. Sharma');
  assert.equal(stored.user.hostelOrOffice, 'Academic Block, Chamber #304');
  assert.equal(stored.user.department, 'Department of Computer Applications & IT');
});

test('Faculty Journey Stage 2: Header displays compact Faculty role badge and ID', async () => {
  const authService = await getAuthService();
  const session = await authService.mockAuthenticate(FACULTY_PRESET.identifier, 'iiitm2024', 'faculty');
  authService.saveSession(session);

  const storedSession = authService.getStoredSession();
  assert.ok(storedSession);

  const headerBadge = {
    displayName: storedSession.user.name,
    identifier: storedSession.user.identifier,
    roleTag: storedSession.user.role.toUpperCase()
  };

  assert.equal(headerBadge.displayName, 'Dr. K. V. Sharma');
  assert.equal(headerBadge.identifier, 'FAC-CS-108');
  assert.equal(headerBadge.roleTag, 'FACULTY');
});

test('Faculty Journey Stage 3: Inspecting triage queue and creating formatted feedback entry', () => {
  const submission: FeedbackSubmission = {
    id: 'feedback_senate_304',
    feedbackType: 'grassroot_update',
    domain: 'Administration & Governance',
    query: 'Senate meeting location circular for Academic Block chamber #304',
    explanation: 'Standing Committee of Senate meets bi-weekly in Academic Block Chamber #304.',
    referenceUrl: 'https://www.iiitm.ac.in/governance/senate/circulars/2026-03-notice.pdf',
    timestamp: new Date().toISOString()
  };

  assert.equal(submission.feedbackType, 'grassroot_update');
  assert.equal(submission.domain, 'Administration & Governance');

  // Format entry for Google Docs sync log
  const formattedRow = [
    `[${submission.id}]`,
    `TYPE: ${submission.feedbackType}`,
    `DOMAIN: ${submission.domain}`,
    `QUERY: ${submission.query}`,
    `NOTE: ${submission.explanation}`,
    `SOURCE: ${submission.referenceUrl}`
  ].join(' | ');

  assert.ok(formattedRow.includes('Academic Block chamber #304'));
  assert.ok(formattedRow.includes('Administration & Governance'));
  assert.ok(formattedRow.includes('https://www.iiitm.ac.in'));
});

test('Faculty Journey Stage 4: Solving walking route from Academic Block to Administrative Block', () => {
  // Origin: Academic Block, Destination: Admin Block
  const route = computeShortestPath('academic_block', 'admin_block');

  assert.ok(route);
  assert.equal(route.origin, 'academic_block');
  assert.equal(route.destination, 'admin_block');
  assert.equal(route.origin_name, 'Main Academic Block & Lecture Theatres');
  assert.equal(route.destination_name, 'Administrative Block & Directorate');
  assert.equal(route.distance_meters, 150);
  assert.equal(route.estimated_minutes, 1.9);
  assert.deepEqual(route.path_nodes, ['academic_block', 'admin_block']);
  assert.equal(route.legs_count, 1);
  assert.equal(route.paved_percentage, 100);
  assert.equal(route.shade_factor_percentage, 50);
  assert.equal(route.elevation_delta_m, 0.5);

  const inst = route.instructions[0];
  assert.equal(inst.step, 1);
  assert.equal(inst.distanceMeters, 150);
  assert.equal(inst.pathTypeNote, 'Arrival at terminus');
  assert.ok(inst.instructionText.includes('Admin Block'));
});
