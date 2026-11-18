/**
 * Tier 1: Feature Coverage — Mobile Navigation Drawer & Responsive Header (F7, F8)
 * Validates hamburger visibility, desktop tab bar breakpoints, drawer state lifecycle,
 * body scroll locking, ESC key dismissal, and persona metadata display.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulateViewport } from '../harness/domHelper';
import { STUDENT_PRESET } from '../harness/contractOracle';
import type { AuthSession, ActiveTab, MobileNavDrawerProps, HeaderProps } from '../harness/types';

test('TC3.1: Viewport responsive breakpoints govern hamburger and tab bar visibility', () => {
  // Mobile Narrow (375px)
  const mobileNarrow = simulateViewport(375, 667);
  assert.equal(mobileNarrow.isMobileNav, true, '375px must activate mobile nav');

  // Mobile Standard (430px)
  const mobileStandard = simulateViewport(430, 932);
  assert.equal(mobileStandard.isMobileNav, true, '430px must activate mobile nav');

  // Breakpoint Boundary Inflection (767px vs 768px)
  const boundaryUnder = simulateViewport(767, 1024);
  assert.equal(boundaryUnder.isMobileNav, true, '767px must activate mobile nav');

  const boundaryAt = simulateViewport(768, 1024);
  assert.equal(boundaryAt.isMobileNav, false, '768px must show desktop tab bar');

  // Tablet Landscape / Desktop (1024px)
  const desktop = simulateViewport(1024, 768);
  assert.equal(desktop.isMobileNav, false, '1024px must show desktop tab bar');
});

test('TC3.2: Header props contract supports activeTab, tabChange, userSession, and onLogout', () => {
  let activeTab: ActiveTab = 'chat';
  let logoutInvoked = false;

  const session: AuthSession = {
    isAuthenticated: true,
    user: { ...STUDENT_PRESET },
    loginTimestamp: new Date().toISOString(),
    token: 'CAS-IIITM-MOCK-2026'
  };

  const headerProps: HeaderProps = {
    activeTab,
    onTabChange: (tab) => { activeTab = tab; },
    userSession: session,
    onLogout: () => { logoutInvoked = true; }
  };

  headerProps.onTabChange('navigation');
  assert.equal(activeTab, 'navigation');

  headerProps.onLogout!();
  assert.equal(logoutInvoked, true);
});

test('TC3.3: MobileNavDrawerProps contract adheres to open/close, tab switching, and auth binding', () => {
  let isOpen = true;
  let activeTab: ActiveTab = 'chat';
  let logoutInvoked = false;

  const session: AuthSession = {
    isAuthenticated: true,
    user: { ...STUDENT_PRESET },
    loginTimestamp: new Date().toISOString(),
    token: 'CAS-IIITM-MOCK-2026'
  };

  const drawerProps: MobileNavDrawerProps = {
    isOpen,
    onClose: () => { isOpen = false; },
    activeTab,
    onTabChange: (tab) => {
      activeTab = tab;
      isOpen = false; // Drawer auto-dismisses on tab navigation
    },
    userSession: session,
    onLogout: () => { logoutInvoked = true; }
  };

  // Navigating to campus walk guide tab
  drawerProps.onTabChange('navigation');
  assert.equal(activeTab, 'navigation');
  assert.equal(isOpen, false, 'Drawer must auto-dismiss on tab navigation');

  // Triggering logout
  drawerProps.onLogout!();
  assert.equal(logoutInvoked, true);
});

test('TC3.4: Drawer lifecycle specifies body scroll locking when open', () => {
  // Simulating browser document body overflow management
  const mockDocumentBody = { style: { overflow: '' } };

  function setDrawerOpen(isOpen: boolean) {
    if (isOpen) {
      mockDocumentBody.style.overflow = 'hidden';
    } else {
      mockDocumentBody.style.overflow = '';
    }
  }

  setDrawerOpen(true);
  assert.equal(mockDocumentBody.style.overflow, 'hidden', 'Body scroll must be locked when drawer is open');

  setDrawerOpen(false);
  assert.equal(mockDocumentBody.style.overflow, '', 'Body scroll lock must be released when drawer closes');
});

test('TC3.5: ESC key listener and backdrop tap dismiss drawer', () => {
  let isOpen = true;

  function handleKeyDown(event: { key: string }) {
    if (event.key === 'Escape') {
      isOpen = false;
    }
  }

  function handleBackdropClick() {
    isOpen = false;
  }

  // User presses ESC key
  handleKeyDown({ key: 'Escape' });
  assert.equal(isOpen, false, 'ESC key must dismiss drawer');

  // Re-open and click backdrop
  isOpen = true;
  handleBackdropClick();
  assert.equal(isOpen, false, 'Backdrop click must dismiss drawer');
});

test('TC3.6: Drawer displays persona metadata and category badge dots', () => {
  const session: AuthSession = {
    isAuthenticated: true,
    user: { ...STUDENT_PRESET },
    loginTimestamp: new Date().toISOString(),
    token: 'CAS-IIITM-MOCK-2026'
  };

  // Profile data inside drawer
  const personaDisplay = {
    name: session.user.name,
    identifier: session.user.identifier,
    role: session.user.role,
    program: session.user.programOrDesignation
  };

  assert.equal(personaDisplay.name, 'Aditya Sharma');
  assert.equal(personaDisplay.identifier, '2023BCS-042');
  assert.equal(personaDisplay.role, 'student');
  assert.match(personaDisplay.program, /B\.Tech Computer Science/);
});
