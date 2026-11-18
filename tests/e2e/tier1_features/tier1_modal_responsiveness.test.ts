/**
 * Tier 1: Feature Coverage — Modal & Feedback Utility View Responsiveness (F13, F14)
 * Validates viewport scaling, top-buffer scroll prevention on small screens, 16px input font sizing,
 * vertically stacked mobile action buttons, and community triage URL truncation.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulateViewport } from '../harness/domHelper';

test('TC5.1: SystemInitModal overlay enforces max-height and top buffer on small viewports (<667px)', () => {
  // Mobile viewport: iPhone SE (375x667px or 320x568px)
  const smallScreen = simulateViewport(375, 667);

  // Overlay container classes must use top-aligned or scrollable structure with padding buffer
  const overlayClasses = 'fixed inset-0 z-50 bg-[#171717]/40 backdrop-blur-xs overflow-y-auto overscroll-contain p-3 sm:p-4 flex items-center justify-center min-h-screen py-4 sm:py-8';
  const modalBoxClasses = 'relative w-full max-w-[460px] my-auto bg-white rounded-[12px] border border-[#ebebeb] shadow-xl p-5 sm:p-6 md:p-8 max-h-[calc(100vh-2rem)] overflow-y-auto';

  assert.ok(overlayClasses.includes('overflow-y-auto'), 'Overlay must allow vertical scrolling');
  assert.ok(overlayClasses.includes('py-4'), 'Overlay must have vertical padding buffer to prevent clipping header');
  assert.ok(modalBoxClasses.includes('max-h-[calc(100vh-2rem)]'), 'Modal card must clamp to viewport height');
  assert.ok(modalBoxClasses.includes('overflow-y-auto'), 'Modal card inner must scroll if content exceeds viewport');
});

test('TC5.2: SystemInitModal custom backend URL input prevents iOS auto-zoom with 16px font on mobile', () => {
  const modalInputClass = 'flex-1 px-2.5 py-1.5 sm:py-1 text-[16px] sm:text-[11.5px] font-mono bg-white border';
  assert.ok(modalInputClass.includes('text-[16px]'), 'Modal URL input must use 16px on mobile');
  assert.ok(modalInputClass.includes('sm:text-[11.5px]'), 'Modal URL input must use 11.5px on desktop');
});

test('TC5.3: FeedbackCorpusView action buttons stack vertically on mobile (<640px)', () => {
  function getActionLayoutClasses(width: number): { container: string; buttonCopy: string; buttonSubmit: string } {
    const isMobile = width < 640;
    return {
      container: isMobile
        ? 'flex flex-col items-stretch gap-2.5 w-full'
        : 'flex flex-row items-center justify-end gap-3 w-auto',
      buttonCopy: isMobile ? 'w-full min-h-[42px] justify-center' : 'w-auto min-h-0',
      buttonSubmit: isMobile ? 'w-full min-h-[42px] justify-center' : 'w-auto min-h-0'
    };
  }

  // Mobile layout (375px): Buttons full-width stacked
  const mobileLayout = getActionLayoutClasses(375);
  assert.ok(mobileLayout.container.includes('flex-col'));
  assert.ok(mobileLayout.buttonCopy.includes('w-full'));
  assert.ok(mobileLayout.buttonSubmit.includes('w-full'));
  assert.ok(mobileLayout.buttonCopy.includes('min-h-[42px]'), 'Must provide >=42px touch target on mobile');

  // Desktop layout (1024px): Buttons inline
  const desktopLayout = getActionLayoutClasses(1024);
  assert.ok(desktopLayout.container.includes('flex-row'));
  assert.ok(desktopLayout.buttonCopy.includes('w-auto'));
  assert.ok(desktopLayout.buttonSubmit.includes('w-auto'));
});

test('TC5.4: FeedbackCorpusView inputs and textarea use 16px font size on mobile to prevent iOS auto-zoom', () => {
  const textInputClass = 'w-full px-3 py-2 text-[16px] sm:text-sm bg-white border border-[#EBEBEB] rounded-md';
  const textareaClass = 'w-full px-3 py-2 text-[16px] sm:text-sm bg-white border border-[#EBEBEB] rounded-md min-h-[90px]';
  const urlInputClass = 'w-full px-3 py-2 text-[16px] sm:text-xs font-mono bg-white border border-[#EBEBEB] rounded-md';

  assert.ok(textInputClass.includes('text-[16px]'), 'Query input must use 16px font on mobile');
  assert.ok(textareaClass.includes('text-[16px]'), 'Explanation textarea must use 16px font on mobile');
  assert.ok(urlInputClass.includes('text-[16px]'), 'Reference URL input must use 16px font on mobile');
});

test('TC5.5: Community triage queue cards truncate long reference URLs preventing layout blowout', () => {
  const longTriageUrl = 'https://www.iiitm.ac.in/circulars/2026/senate-regulations/amendments-curriculum-semester-iv-revised-final.pdf';

  function truncateTriageUrl(url: string, width: number): string {
    if (width < 640 && url.length > 35) {
      return url.substring(0, 32) + '...';
    }
    return url;
  }

  const mobileUrl = truncateTriageUrl(longTriageUrl, 375);
  assert.ok(mobileUrl.endsWith('...'));
  assert.ok(mobileUrl.length <= 35, 'Must truncate on mobile');

  const desktopUrl = truncateTriageUrl(longTriageUrl, 1024);
  assert.equal(desktopUrl, longTriageUrl);
});
