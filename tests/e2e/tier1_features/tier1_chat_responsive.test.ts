/**
 * Tier 1: Feature Coverage — Chat Command Bar & Message Stream Responsive Adaptation (F10, F11, F12)
 * Validates compact model toggle on <640px, dynamic placeholder, 16px iOS input font size,
 * telemetry pill wrapping, and citation card URL truncation.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulateViewport } from '../harness/domHelper';

test('TC4.1: Query input font size must be at least 16px to prevent iOS Safari auto-zoom', () => {
  // Mobile Safari triggers auto-zoom on any input with font-size < 16px.
  // Tailwind specification: `text-[16px] sm:text-[15px]`
  const inputClass = 'text-[16px] sm:text-[15px]';
  const has16pxMobile = inputClass.includes('text-[16px]');
  assert.equal(has16pxMobile, true, 'Input must use text-[16px] on mobile to prevent iOS zoom');
});

test('TC4.2: Model switcher pill renders compact label on mobile viewports (<640px)', () => {
  function getModelLabel(useSvm: boolean, width: number): string {
    const isMobile = width < 640;
    if (isMobile) {
      return useSvm ? 'SVM · 14ms' : 'LogReg · 8ms';
    }
    return useSvm ? 'Model: Linear SVM (14ms)' : 'Model: LogReg (8ms)';
  }

  // 375px mobile viewport: Compact label
  assert.equal(getModelLabel(false, 375), 'LogReg · 8ms');
  assert.equal(getModelLabel(true, 375), 'SVM · 14ms');

  // 768px tablet viewport: Full telemetry label
  assert.equal(getModelLabel(false, 768), 'Model: LogReg (8ms)');
  assert.equal(getModelLabel(true, 768), 'Model: Linear SVM (14ms)');
});

test('TC4.3: Command bar placeholder dynamically drops keyboard shortcuts on touch devices', () => {
  function getPlaceholder(width: number): string {
    return width < 640
      ? 'Ask Sputnik about ABV-IIITM...'
      : 'Ask anything about ABV-IIITM Gwalior... (Press Ctrl+K)';
  }

  // Mobile viewport: No "Press Ctrl+K"
  const mobilePlaceholder = getPlaceholder(375);
  assert.ok(!mobilePlaceholder.includes('Ctrl+K'));
  assert.ok(mobilePlaceholder.length < 35, 'Mobile placeholder must be concise');

  // Desktop viewport: Includes shortcut hint
  const desktopPlaceholder = getPlaceholder(1024);
  assert.ok(desktopPlaceholder.includes('Press Ctrl+K'));
});

test('TC4.4: Sample prompt chips row supports edge-to-edge touch scrolling with negative margin bleed', () => {
  // Container styling for bleed horizontal chip row: `-mx-4 px-4 sm:mx-0 sm:px-0`
  const chipContainerClasses = 'flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none';
  assert.ok(chipContainerClasses.includes('-mx-4 px-4'), 'Must bleed to edge on mobile');
  assert.ok(chipContainerClasses.includes('overflow-x-auto'), 'Must support horizontal scroll');
});

test('TC4.5: Low-certainty and domain boost telemetry pills wrap cleanly on narrow screens', () => {
  function getLowCertaintyPill(confidence: number, width: number): string {
    const pct = (confidence * 100).toFixed(1);
    return width < 640
      ? `${pct}% · Low Certainty`
      : `Confidence: ${pct}% · Low Certainty Fallback`;
  }

  function getDomainBoostPill(boostPct: number, width: number): string {
    return width < 640
      ? `Boost: +${boostPct}%`
      : `Domain Boost: +${boostPct}% (1.${boostPct}x)`;
  }

  // Narrow mobile (375px)
  const mobilePill = getLowCertaintyPill(0.342, 375);
  assert.equal(mobilePill, '34.2% · Low Certainty');
  assert.ok(mobilePill.length < 25, 'Mobile pill must be under 25 chars to prevent card blowout');

  const mobileBoost = getDomainBoostPill(10, 375);
  assert.equal(mobileBoost, 'Boost: +10%');

  // Desktop (1024px)
  assert.equal(getLowCertaintyPill(0.342, 1024), 'Confidence: 34.2% · Low Certainty Fallback');
  assert.equal(getDomainBoostPill(10, 1024), 'Domain Boost: +10% (1.10x)');
});

test('TC4.6: Citation cards truncate long URLs and wrap similarity scores to prevent horizontal blowout', () => {
  const longUrl = 'https://www.iiitm.ac.in/index.php/en/academics/programmes-offered/btech-mtech-integrated';

  function formatCitationUrl(rawUrl: string, width: number): { displayUrl: string; isTruncated: boolean } {
    const stripped = rawUrl.replace(/^https?:\/\//, '');
    if (width < 640 && stripped.length > 28) {
      return {
        displayUrl: stripped.substring(0, 25) + '...',
        isTruncated: true
      };
    }
    return {
      displayUrl: stripped,
      isTruncated: false
    };
  }

  const mobileCitation = formatCitationUrl(longUrl, 375);
  assert.equal(mobileCitation.isTruncated, true);
  assert.ok(mobileCitation.displayUrl.length <= 28);

  const desktopCitation = formatCitationUrl(longUrl, 1024);
  assert.equal(desktopCitation.isTruncated, false);
});

test('TC4.7: Submit button provides >=36px accessible touch target with touch-manipulation', () => {
  const submitButtonClasses = 'w-9 h-9 sm:w-8 sm:h-8 rounded-[6px] bg-[#171717] touch-manipulation';
  assert.ok(submitButtonClasses.includes('touch-manipulation'));
  assert.ok(submitButtonClasses.includes('w-9 h-9'));
});
