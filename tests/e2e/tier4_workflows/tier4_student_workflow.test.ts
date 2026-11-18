/**
 * Tier 4: Real-World Workflows — End-to-End Student Campus Journey
 * Simulates Aditya Sharma (2023BCS-042):
 * 1. Sign in via Student Portal quick-fill
 * 2. Ask mess query via mobile Ask Sputnik command bar
 * 3. Verify ML intent classification (Campus Facilities & Hostels)
 * 4. Navigate to Central Mess via Campus Walk Guide
 * 5. Solve Dijkstra route and inspect turn-by-turn directions
 */

import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setupMockStorage, simulateViewport } from '../harness/domHelper';
import { getAuthService, STUDENT_PRESET } from '../harness/contractOracle';
import { sendChatQuery } from '../../../src/services/sputnikApi';
import { computeShortestPath } from '../../../src/data/campusGraphData';

beforeEach(() => {
  setupMockStorage();
});

test('Student Journey Stage 1: Authentication via Student Portal quick-fill preset', async () => {
  const authService = await getAuthService();

  // Fresh unauthenticated boot
  assert.equal(authService.getStoredSession(), null);

  // Student clicks quick-fill preset for Aditya Sharma
  const session = await authService.mockAuthenticate(
    STUDENT_PRESET.identifier,
    'iiitm2024',
    'student'
  );
  authService.saveSession(session);

  const stored = authService.getStoredSession();
  assert.ok(stored);
  assert.equal(stored.isAuthenticated, true);
  assert.equal(stored.user.identifier, '2023BCS-042');
  assert.equal(stored.user.name, 'Aditya Sharma');
  assert.equal(stored.user.hostelOrOffice, 'Aravali Boys Hostel (BH-1), Room #214');
  assert.ok(stored.token.startsWith('CAS-IIITM-'));
});

test('Student Journey Stage 2: Asking mess dining query via mobile ChatView', async () => {
  const viewport = simulateViewport(375, 667);
  assert.equal(viewport.isCompactMobile, true);
  assert.equal(viewport.isCompactModelSwitcher, true);

  // Student enters mess inquiry on mobile keyboard
  const query = 'What are the dining mess timings in BH-1 hostel?';
  const response = await sendChatQuery({ query, use_svm: false });

  assert.ok(response);
  assert.equal(response.category, 'Campus Facilities & Hostels');
  assert.equal(response.category_id, 3);
  assert.ok(response.confidence >= 0.5);
  assert.ok(response.answer.includes('breakfast') || response.answer.includes('dining') || response.answer.includes('mess'));
  assert.ok(response.sources.length > 0);
  assert.ok(response.retrieved_excerpts.some((e) => e.doc_id === 'doc_142' || e.doc_id === 'doc_143'));
});

test('Student Journey Stage 3: Resolving shortest walking route from Aravali Hostel to Central Mess', () => {
  // Origin: Aravali Boys Hostel (bh1), Destination: Central Mess (central_mess)
  const route = computeShortestPath('bh1', 'central_mess');

  assert.ok(route);
  assert.equal(route.origin, 'bh1');
  assert.equal(route.destination, 'central_mess');
  assert.equal(route.origin_name, 'Aravali Boys Hostel (BH-1)');
  assert.equal(route.destination_name, 'Central Dining & Student Mess');
  assert.equal(route.distance_meters, 120);
  assert.equal(route.estimated_minutes, 1.5);
  assert.deepEqual(route.path_nodes, ['bh1', 'central_mess']);
  assert.equal(route.legs_count, 1);
  assert.equal(route.instructions.length, 1);
  assert.ok(route.instructions[0].instructionText.includes('Central Mess'));
  assert.equal(route.paved_percentage, 100);
});

test('Student Journey Stage 4: Reviewing turn-by-turn guidance and itinerary clipboard text', () => {
  const route = computeShortestPath('bh1', 'central_mess');
  assert.ok(route);

  // Formatted step instructions
  const step = route.instructions[0];
  assert.equal(step.step, 1);
  assert.equal(step.distanceMeters, 120);
  assert.equal(step.estimatedMinutes, 1.5);
  assert.equal(step.pathTypeNote, 'Arrival at terminus');

  // Verify copy itinerary text formatting
  const itinerary = [
    `Route: ${route.origin_name} to ${route.destination_name}`,
    `Distance: ${route.distance_meters}m · Est. Time: ~${route.estimated_minutes} mins`,
    `Step 1: ${step.instructionText}`
  ].join('\n');

  assert.ok(itinerary.includes('Aravali Boys Hostel'));
  assert.ok(itinerary.includes('Central Dining & Student Mess'));
  assert.ok(itinerary.includes('120m'));
});
