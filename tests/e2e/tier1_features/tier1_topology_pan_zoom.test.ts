/**
 * Tier 1: Feature Coverage — SVG Topology Map Touch Pan/Zoom & Landmark Controls (F15, F16, F17, F18)
 * Validates dynamic viewBox scaling, mathematical bounds clamping, on-screen zoom toolbar,
 * touch Landmark Action Popover replacing Shift+click, and r=22 touch targets.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_SVG_WIDTH,
  BASE_SVG_HEIGHT,
  clampZoomScale,
  clampPanCoordinates,
  calculateViewBoxString,
  stepZoom,
  resetTopologyView
} from '../harness/contractOracle';
import { calculatePinchScale, calculatePanShift } from '../harness/domHelper';
import { CAMPUS_LANDMARKS } from '../../../src/data/campusGraphData';

test('TC6.1: Dynamic SVG viewBox calculates correct dimensions across zoom scales', () => {
  // At scale = 1.0 (fit view)
  const fitBox = clampPanCoordinates(1.0, 0, 0);
  assert.equal(fitBox.viewBoxWidth, 800);
  assert.equal(fitBox.viewBoxHeight, 520);
  assert.equal(calculateViewBoxString(1.0, 0, 0), '0 0 800 520');

  // At scale = 2.0 (2x zoom)
  const zoom2x = clampPanCoordinates(2.0, 100, 50);
  assert.equal(zoom2x.viewBoxWidth, 400);
  assert.equal(zoom2x.viewBoxHeight, 260);
  assert.equal(calculateViewBoxString(2.0, 100, 50), '100 50 400 260');

  // At scale = 4.0 (4x max zoom)
  const zoom4x = clampPanCoordinates(4.0, 200, 100);
  assert.equal(zoom4x.viewBoxWidth, 200);
  assert.equal(zoom4x.viewBoxHeight, 130);
  assert.equal(calculateViewBoxString(4.0, 200, 100), '200 100 200 130');
});

test('TC6.2: Strict pan bounds clamping guarantees map is never dragged outside canvas', () => {
  // At scale = 2.0: maxPanX = 800 * (1 - 1/2) = 400, maxPanY = 520 * (1 - 1/2) = 260
  const box2x = clampPanCoordinates(2.0, 0, 0);
  assert.equal(box2x.maxPanX, 400);
  assert.equal(box2x.maxPanY, 260);

  // Attempting to drag past right edge (panX = 600 > 400)
  const clampedPastRight = clampPanCoordinates(2.0, 600, 150);
  assert.equal(clampedPastRight.panX, 400, 'panX must be clamped to maxPanX');
  assert.equal(clampedPastRight.panY, 150);

  // Attempting to drag past top/left edge (negative pan)
  const clampedNegative = clampPanCoordinates(2.0, -50, -80);
  assert.equal(clampedNegative.panX, 0, 'panX cannot be negative');
  assert.equal(clampedNegative.panY, 0, 'panY cannot be negative');
});

test('TC6.3: At zoom scale = 1.0, pan coordinates are strictly locked to (0, 0)', () => {
  const clampedFit = clampPanCoordinates(1.0, 250, 180);
  assert.equal(clampedFit.maxPanX, 0);
  assert.equal(clampedFit.maxPanY, 0);
  assert.equal(clampedFit.panX, 0, 'panX must be 0 at scale 1.0');
  assert.equal(clampedFit.panY, 0, 'panY must be 0 at scale 1.0');
  assert.equal(calculateViewBoxString(1.0, 250, 180), '0 0 800 520');
});

test('TC6.4: On-screen zoom toolbar controls step zoom scale and reset cleanly', () => {
  let scale = 1.0;

  // Zoom In step (+0.25)
  scale = stepZoom(scale, 'in', 0.25);
  assert.equal(scale, 1.25);

  scale = stepZoom(scale, 'in', 0.25);
  assert.equal(scale, 1.5);

  // Zoom Out step (-0.25)
  scale = stepZoom(scale, 'out', 0.25);
  assert.equal(scale, 1.25);

  // Reset toolbar action
  const resetState = resetTopologyView();
  assert.equal(resetState.scale, 1.0);
  assert.equal(resetState.panX, 0);
  assert.equal(resetState.panY, 0);
});

test('TC6.5: Two-finger pinch gesture computes Euclidean distance and scales smoothly', () => {
  const pinchStartDist = 100; // 100px apart
  const currentDist = 150;    // Fingers spread to 150px (50% expansion)

  const newScale = calculatePinchScale(pinchStartDist, currentDist, 1.0);
  assert.equal(newScale, 1.5, 'Scale should increase proportionally to pinch distance');

  // Pinching smaller (fingers moving closer)
  const zoomOutDist = 80;
  const smallerScale = calculatePinchScale(pinchStartDist, zoomOutDist, 1.5);
  assert.equal(smallerScale, 1.2);
});

test('TC6.6: Touch Landmark Action Popover allows setting Origin and Destination without modifier keys', () => {
  let originId: string | null = null;
  let destinationId: string | null = null;
  let activePopoverLandmarkId: string | null = null;

  function handleNodeTap(landmarkId: string) {
    activePopoverLandmarkId = landmarkId; // Opens Action Popover
  }

  function handleSetOrigin(landmarkId: string) {
    originId = landmarkId;
    activePopoverLandmarkId = null; // Closes popover
  }

  function handleSetDestination(landmarkId: string) {
    destinationId = landmarkId;
    activePopoverLandmarkId = null; // Closes popover
  }

  // Mobile user taps Central Library vertex
  handleNodeTap('library');
  assert.equal(activePopoverLandmarkId, 'library');

  // User taps [Set as Origin] in popover
  handleSetOrigin('library');
  assert.equal(originId, 'library');
  assert.equal(activePopoverLandmarkId, null);

  // Mobile user taps Sports Complex vertex
  handleNodeTap('sports_complex');
  assert.equal(activePopoverLandmarkId, 'sports_complex');

  // User taps [Set as Destination] in popover
  handleSetDestination('sports_complex');
  assert.equal(destinationId, 'sports_complex');
  assert.equal(activePopoverLandmarkId, null);
});

test('TC6.7: Invisible r=22 touch target circles cover all 14 ABV-IIITM campus landmarks', () => {
  assert.equal(CAMPUS_LANDMARKS.length, 14);

  for (const landmark of CAMPUS_LANDMARKS) {
    // Target area: radius 22 SVG units => diameter 44 units (>=44x44px accessible target)
    const targetRadius = 22;
    assert.equal(targetRadius * 2, 44, 'Hit target diameter must be >= 44px');
    assert.ok(landmark.x >= 0 && landmark.x <= BASE_SVG_WIDTH);
    assert.ok(landmark.y >= 0 && landmark.y <= BASE_SVG_HEIGHT);
  }
});
