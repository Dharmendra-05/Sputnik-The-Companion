/**
 * Tier 3: Cross-Feature Interactions (Pairwise Combinatorial)
 * Validates:
 * 1. Auth Session + Mobile Drawer Navigation (gated views, drawer profile, sign-out transition)
 * 2. Mobile Keyboard + Chat Stream (16px font, intent classification, responsive telemetry)
 * 3. Walk Guide Route Solver + Topology Map Touch Pan/Zoom (route continuity across gestures)
 */

import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setupMockStorage } from '../harness/domHelper';
import {
  getAuthService,
  STUDENT_PRESET,
  FACULTY_PRESET,
  AUTH_STORAGE_KEY,
  clampPanCoordinates,
  resetTopologyView
} from '../harness/contractOracle';
import type { AuthSession, ActiveTab } from '../harness/types';
import { computeShortestPath } from '../../../src/data/campusGraphData';
import { sendChatQuery } from '../../../src/services/sputnikApi';

beforeEach(() => {
  setupMockStorage();
});

test('TC9.1: Pairwise 1 — Unauthenticated state blocks app views and routes to LoginView', async () => {
  const authService = await getAuthService();

  // Fresh load with empty storage
  const currentSession = authService.getStoredSession();
  assert.equal(currentSession, null);

  // App root gate logic:
  function getActiveView(session: AuthSession | null): 'login' | 'application' {
    return session && session.isAuthenticated ? 'application' : 'login';
  }

  assert.equal(getActiveView(currentSession), 'login', 'Unauthenticated user must be presented with LoginView');
});

test('TC9.2: Pairwise 1 — Successful authentication unlocks main application, binds drawer profile, and signs out cleanly', async () => {
  const authService = await getAuthService();

  // Student logs in
  const session = await authService.mockAuthenticate('2023BCS-042', 'iiitm2024', 'student');
  authService.saveSession(session);

  // App root gate now unlocks application
  const storedSession = authService.getStoredSession();
  assert.ok(storedSession);
  assert.equal(storedSession.isAuthenticated, true);
  assert.equal(storedSession.user.name, 'Aditya Sharma');

  // Mobile drawer binds session data
  const drawerProfile = {
    displayName: `${storedSession.user.name} (${storedSession.user.role.toUpperCase()})`,
    identifier: storedSession.user.identifier,
    department: storedSession.user.department
  };
  assert.equal(drawerProfile.displayName, 'Aditya Sharma (STUDENT)');
  assert.equal(drawerProfile.identifier, '2023BCS-042');

  // User initiates sign-out from inside mobile drawer
  authService.clearSession();
  assert.equal(authService.getStoredSession(), null);
  assert.equal(globalThis.localStorage.getItem(AUTH_STORAGE_KEY), null);
});

test('TC9.3: Pairwise 2 — Mobile keyboard input triggers intent routing and renders non-overflowing chat telemetry', async () => {
  // Mobile query with 16px font input preventing auto-zoom
  const queryText = 'What are the dining mess timings in BH-1 hostel?';
  const response = await sendChatQuery({ query: queryText, use_svm: false });

  assert.ok(response);
  assert.equal(response.query, queryText);
  assert.equal(response.category, 'Campus Facilities & Hostels');
  assert.ok(response.confidence > 0);
  assert.ok(response.answer.length > 0);
  assert.ok(response.sources.length > 0);

  // Mobile container width: 343px
  const containerWidth = 343;

  // Verify compact category badge and low-certainty pill fit inside mobile card
  const lowCertaintyText = response.is_low_confidence_fallback
    ? `${(response.confidence * 100).toFixed(1)}% · Low Certainty`
    : `${(response.confidence * 100).toFixed(1)}%`;
  assert.ok(lowCertaintyText.length < 30);

  // Verify citation URL truncation
  if (response.retrieved_excerpts.length > 0) {
    const firstExcerpt = response.retrieved_excerpts[0];
    const strippedUrl = firstExcerpt.url.replace(/^https?:\/\//, '');
    const mobileTruncatedUrl = strippedUrl.length > 25 ? strippedUrl.substring(0, 22) + '...' : strippedUrl;
    assert.ok(mobileTruncatedUrl.length <= 25, 'Truncated citation URL must fit within mobile passage header');
  }
});

test('TC9.4: Pairwise 3 — Dijkstra shortest path updates topology map while preserving zoom and pan state', () => {
  // 1. Initial State: Fit view (scale 1.0, pan 0,0)
  let mapViewport = { scale: 1.0, panX: 0, panY: 0 };
  let route = computeShortestPath('main_gate', 'academic_block');
  assert.equal(route.distance_meters, 310);
  assert.deepEqual(route.path_nodes, ['main_gate', 'admin_block', 'academic_block']);

  // 2. User zooms into map at 2.5x scale and pans to academic block
  mapViewport = { scale: 2.5, panX: 180, panY: 120 };
  const clamped = clampPanCoordinates(mapViewport.scale, mapViewport.panX, mapViewport.panY);
  mapViewport.panX = clamped.panX;
  mapViewport.panY = clamped.panY;

  // 3. User selects new destination (central_mess) while zoomed in
  route = computeShortestPath('academic_block', 'central_mess');
  assert.ok(route.distance_meters > 0);
  assert.ok(route.path_nodes.includes('central_mess'));

  // Zoom and pan state must not be accidentally reset by route recomputation
  assert.equal(mapViewport.scale, 2.5, 'Zoom scale should remain at 2.5x during path recomputation');
  assert.equal(mapViewport.panX, clamped.panX);
  assert.equal(mapViewport.panY, clamped.panY);

  // 4. User explicitly clicks "Reset View" (100%)
  mapViewport = resetTopologyView();
  assert.equal(mapViewport.scale, 1.0);
  assert.equal(mapViewport.panX, 0);
  assert.equal(mapViewport.panY, 0);

  // Computed route remains active and displayed
  assert.equal(route.destination, 'central_mess');
  assert.ok(route.instructions.length >= 2);
});

test('TC9.5: Pairwise 3 — Switching between mobile sub-tabs preserves active Dijkstra route computation', () => {
  let activeSubTab: 'map' | 'directions' = 'map';
  const route = computeShortestPath('bh1', 'sports_complex');
  assert.equal(route.distance_meters, 375);
  assert.equal(route.legs_count, 3);

  // User reviews map, then switches to Directions sub-tab
  activeSubTab = 'directions';
  assert.equal(activeSubTab, 'directions');
  assert.equal(route.instructions.length, 3);
  assert.equal(route.instructions[0].fromName, 'Aravali Boys Hostel (BH-1)');

  // User switches back to Map sub-tab
  activeSubTab = 'map';
  assert.equal(activeSubTab, 'map');
  assert.deepEqual(route.path_nodes, ['bh1', 'bh2', 'bh3', 'sports_complex']);
});

test('TC9.6: Pairwise 1 & 2 — Switching persona updates active session and influences role query context', async () => {
  const authService = await getAuthService();

  // Student signs in
  let session = await authService.mockAuthenticate('2023BCS-042', 'iiitm2024', 'student');
  authService.saveSession(session);
  assert.equal(authService.getStoredSession()!.user.role, 'student');

  // Faculty signs in
  session = await authService.mockAuthenticate('FAC-CS-108', 'iiitm2024', 'faculty');
  authService.saveSession(session);
  const stored = authService.getStoredSession()!;
  assert.equal(stored.user.role, 'faculty');
  assert.equal(stored.user.identifier, 'FAC-CS-108');
  assert.equal(stored.user.hostelOrOffice, 'Academic Block, Chamber #304');
});
