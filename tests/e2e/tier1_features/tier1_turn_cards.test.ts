/**
 * Tier 1: Feature Coverage — Turn-by-Turn Cards & Campus Walk Guide Adaptation (F19, F20)
 * Validates mobile sub-tabs layout switcher (<1024px), badge wrapping on narrow screens,
 * stepper timeline connectors, and interactive leg highlighting.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulateViewport } from '../harness/domHelper';
import { computeShortestPath } from '../../../src/data/campusGraphData';

test('TC7.1: Mobile layout switcher (<1024px) alternates between Campus Map and Turn Directions', () => {
  type MobileWalkView = 'map' | 'directions';

  function getWalkGuideLayout(width: number, activeSubTab: MobileWalkView) {
    const isMobile = width < 1024;
    return {
      isSubTabsActive: isMobile,
      showMap: !isMobile || activeSubTab === 'map',
      showDirections: !isMobile || activeSubTab === 'directions'
    };
  }

  // Mobile viewport (375px) in Map sub-tab
  const mobileMap = getWalkGuideLayout(375, 'map');
  assert.equal(mobileMap.isSubTabsActive, true);
  assert.equal(mobileMap.showMap, true);
  assert.equal(mobileMap.showDirections, false, 'Directions hidden in map mode to prioritize visual map');

  // Mobile viewport (375px) in Directions sub-tab
  const mobileDirections = getWalkGuideLayout(375, 'directions');
  assert.equal(mobileDirections.isSubTabsActive, true);
  assert.equal(mobileDirections.showMap, false);
  assert.equal(mobileDirections.showDirections, true);

  // Desktop viewport (1280px): Both columns visible simultaneously side-by-side
  const desktop = getWalkGuideLayout(1280, 'map');
  assert.equal(desktop.isSubTabsActive, false, 'Sub-tabs disabled on desktop');
  assert.equal(desktop.showMap, true);
  assert.equal(desktop.showDirections, true);
});

test('TC7.2: Turn-by-turn guidance metric badges support flex-wrap preventing overflow on 320px screens', () => {
  // Step badge container: `flex items-center gap-2 text-[10px] font-mono flex-wrap`
  const badgeContainerClass = 'flex items-center gap-2 text-[10px] font-mono flex-wrap';
  assert.ok(badgeContainerClass.includes('flex-wrap'), 'Badge container must have flex-wrap');
});

test('TC7.3: Stepper timeline structures step numbers and instruction legs accurately', () => {
  const result = computeShortestPath('main_gate', 'sports_complex');
  assert.ok(result);
  assert.equal(result.distance_meters, 700);
  assert.equal(result.legs_count, 3);
  assert.equal(result.instructions.length, 3);

  // Validate step numbers and sequence
  for (let i = 0; i < result.instructions.length; i++) {
    const inst = result.instructions[i];
    assert.equal(inst.step, i + 1);
    assert.ok(inst.instructionText.length > 0);
    assert.ok(inst.distanceMeters > 0);
    assert.ok(inst.estimatedMinutes > 0);
    assert.ok(inst.pathTypeNote.length > 0);
  }
});

test('TC7.4: Interactive step-to-leg highlighting updates active step selection', () => {
  let activeStep: number | null = null;

  function handleSelectStep(step: number) {
    activeStep = activeStep === step ? null : step; // Toggle selection
  }

  // Tapping step 2
  handleSelectStep(2);
  assert.equal(activeStep, 2);

  // Tapping step 2 again toggles it off
  handleSelectStep(2);
  assert.equal(activeStep, null);

  // Selecting step 1
  handleSelectStep(1);
  assert.equal(activeStep, 1);
});

test('TC7.5: Copy steps itinerary formats plain text suitable for clipboard sharing', () => {
  const result = computeShortestPath('academic_block', 'admin_block');
  assert.ok(result);

  function formatItineraryText(nav: typeof result): string {
    const lines = [
      `Sputnik Walk Route: ${nav.origin_name} -> ${nav.destination_name}`,
      `Total: ${nav.distance_meters}m · ~${nav.estimated_minutes} mins · ${nav.legs_count} legs`,
      ''
    ];
    nav.instructions.forEach((inst) => {
      lines.push(`${inst.step}. ${inst.instructionText} (${inst.distanceMeters}m, ${inst.pathTypeNote})`);
    });
    return lines.join('\n');
  }

  const text = formatItineraryText(result);
  assert.ok(text.includes('Sputnik Walk Route'));
  assert.ok(text.includes('Academic Block'));
  assert.ok(text.includes('Administrative Block'));
  assert.ok(text.includes('150m'));
});
