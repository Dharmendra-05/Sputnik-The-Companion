/**
 * Sputnik M2 Adversarial Session Gate & Concurrency Test Suite
 * Runner: npx tsx --test tests/adversarial/session_gate_adversarial.test.ts
 *
 * Systematic verification against:
 * 1. Rapid Concurrent Login / Logout Transitions & Lifecycle Idempotency
 * 2. StorageEvent Cross-Tab Synchronization & Mobile Drawer Auto-Dismissal
 * 3. URL Parameter Deep-Linking & Preservation Across Login Transitions
 * 4. Storage Tampering & Malicious Payload Self-Healing Infiltration
 * 5. Window Resize & Event Listener Lifecycle Cleanup
 */

(import.meta as any).env = { VITE_SPUTNIK_API_URL: 'http://localhost:8000' };

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

import App from '../../src/App';
import {
  saveSession,
  clearSession,
  getStoredSession,
  STORAGE_KEY,
  STUDENT_PRESET,
  FACULTY_PRESET,
} from '../../src/services/authService';
import { AuthSession } from '../../src/types/sputnik';

// ============================================================================
// Lightweight Headless DOM & Storage Test Harness
// ============================================================================

class MockElement {
  nodeType = 1;
  tagName = 'DIV';
  nodeName = 'DIV';
  style: Record<string, string> = {};
  childNodes: any[] = [];
  attributes: Record<string, string> = {};
  ownerDocument: any = null;
  parentNode: any = null;

  setAttribute(k: string, v: string) {
    this.attributes[k] = String(v);
  }
  getAttribute(k: string) {
    return this.attributes[k] ?? null;
  }
  removeAttribute(k: string) {
    delete this.attributes[k];
  }
  appendChild(c: any) {
    this.childNodes.push(c);
    c.parentNode = this;
    return c;
  }
  removeChild(c: any) {
    const i = this.childNodes.indexOf(c);
    if (i >= 0) {
      this.childNodes.splice(i, 1);
      c.parentNode = null;
    }
    return c;
  }
  insertBefore(n: any, _r: any) {
    this.childNodes.push(n);
    n.parentNode = this;
    return n;
  }
  addEventListener() {}
  removeEventListener() {}
  dispatchEvent() {
    return true;
  }
  contains() {
    return true;
  }
  focus() {}
  blur() {}
}

class MockDocument {
  nodeType = 9;
  activeElement: any = null;
  defaultView: any = null;
  documentElement: any = null;
  body: any = null;

  createElement(tag: string): HTMLElement {
    const el = new MockElement();
    el.tagName = tag.toUpperCase();
    el.nodeName = tag.toUpperCase();
    el.ownerDocument = this;
    return el as unknown as HTMLElement;
  }
  createElementNS(_ns: string, tag: string) {
    return this.createElement(tag);
  }
  createTextNode(t: string) {
    return { nodeType: 3, nodeValue: t, textContent: t, parentNode: null, ownerDocument: this };
  }
  createComment(t: string) {
    return { nodeType: 8, nodeValue: t, textContent: t, parentNode: null, ownerDocument: this };
  }
  addEventListener() {}
  removeEventListener() {}
}

class MockStorage implements Storage {
  private map = new Map<string, string>();

  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, String(value));
  }
}

// Helper to query element by aria-label
function findElementByAriaLabel(root: any, label: string): any {
  if (!root) return null;
  if (root.attributes && root.attributes['aria-label'] === label) return root;
  for (const child of root.childNodes || []) {
    const found = findElementByAriaLabel(child, label);
    if (found) return found;
  }
  return null;
}

// Helper to query element by tag name
function findElementByTag(root: any, tag: string): any {
  if (!root) return null;
  if (root.tagName === tag.toUpperCase()) return root;
  for (const child of root.childNodes || []) {
    const found = findElementByTag(child, tag);
    if (found) return found;
  }
  return null;
}

// Extract callback from React fiber tree
function findFiberProp(element: any, propName: string): any {
  if (!element) return null;
  const fiberKey = Object.keys(element).find((k) => k.startsWith('__reactFiber$'));
  let curr = element[fiberKey!];
  while (curr) {
    if (curr.memoizedProps && curr.memoizedProps[propName]) {
      return curr.memoizedProps[propName];
    }
    curr = curr.return;
  }
  return null;
}

// ============================================================================
// Test Suite Setup
// ============================================================================

describe('Adversarial Stress Verification: Session Gate & Concurrency Lifecycle (Milestone M2)', () => {
  let doc: MockDocument;
  let win: any;
  let listeners: Record<string, Function[]>;
  let mockStorage: MockStorage;

  beforeEach(() => {
    listeners = {};
    doc = new MockDocument();
    doc.documentElement = doc.createElement('html');
    doc.body = doc.createElement('body');
    doc.activeElement = doc.body;

    mockStorage = new MockStorage();
    mockStorage.setItem('sputnik_backend_url', 'http://localhost:8000');

    win = {
      document: doc,
      Element: MockElement,
      HTMLElement: MockElement,
      HTMLIFrameElement: class {},
      addEventListener(event: string, fn: Function) {
        listeners[event] = listeners[event] || [];
        listeners[event].push(fn);
      },
      removeEventListener(event: string, fn: Function) {
        if (listeners[event]) {
          listeners[event] = listeners[event].filter((f) => f !== fn);
        }
      },
      innerWidth: 1024,
      location: { search: '' },
      localStorage: mockStorage,
    };
    doc.defaultView = win;

    globalThis.window = win;
    globalThis.document = doc as any;
    globalThis.Element = MockElement as any;
    globalThis.HTMLElement = MockElement as any;
    globalThis.HTMLIFrameElement = win.HTMLIFrameElement;
    globalThis.localStorage = mockStorage;
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

    clearSession();
  });

  afterEach(() => {
    mockStorage.clear();
    clearSession();
  });

  // ==========================================================================
  // Suite 1: Concurrency & Rapid Authentication Transitions
  // ==========================================================================
  describe('Suite 1: Rapid Concurrent Login/Logout Transitions & Lifecycle Idempotency', () => {
    it('1.1 Rapid consecutive login and logout cycles (50 cycles) smoothly toggle between LoginView and App Shell', async () => {
      const container = doc.createElement('div');
      const root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(App));
      });

      const studentSession: AuthSession = {
        isAuthenticated: true,
        user: { ...STUDENT_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-CYCLE-STD',
      };

      const facultySession: AuthSession = {
        isAuthenticated: true,
        user: { ...FACULTY_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-CYCLE-FAC',
      };

      for (let i = 0; i < 50; i++) {
        // Find LoginView onLoginSuccess
        const onLoginSuccess = findFiberProp(container.childNodes[0], 'onLoginSuccess');
        assert.equal(typeof onLoginSuccess, 'function', `Missing onLoginSuccess at cycle ${i}`);

        // Login transition
        await act(async () => {
          onLoginSuccess(i % 2 === 0 ? studentSession : facultySession);
        });

        // Verify transitioned to App Shell (Header element exists)
        const headerEl = findElementByTag(container, 'HEADER');
        assert.ok(headerEl, `Expected HEADER in App Shell at cycle ${i}`);

        // Find Header onLogout
        const onLogout = findFiberProp(headerEl, 'onLogout');
        assert.equal(typeof onLogout, 'function', `Missing onLogout at cycle ${i}`);

        // Logout transition
        await act(async () => {
          onLogout();
        });

        // Verify transitioned back to LoginView (Footer element exists in LoginView)
        const footerEl = findElementByTag(container, 'FOOTER');
        assert.ok(footerEl, `Expected FOOTER in LoginView at cycle ${i}`);
        assert.equal(getStoredSession(), null, `Storage must be null after logout at cycle ${i}`);
      }

      await act(async () => {
        root.unmount();
      });
    });

    it('1.2 Alternating persona switching (Student <-> Faculty) cleanly rebinds session metadata', async () => {
      const container = doc.createElement('div');
      const root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(App));
      });

      const onLoginSuccess = findFiberProp(container.childNodes[0], 'onLoginSuccess');

      // 1. Sign in as Student
      await act(async () => {
        onLoginSuccess({
          isAuthenticated: true,
          user: { ...STUDENT_PRESET },
          loginTimestamp: new Date().toISOString(),
          token: 'CAS-IIITM-TEST-STD',
        });
      });

      let stored = getStoredSession();
      assert.ok(stored);
      assert.equal(stored.user.role, 'student');
      assert.equal(stored.user.identifier, '2023BCS-042');

      // 2. Switch directly to Faculty
      await act(async () => {
        onLoginSuccess({
          isAuthenticated: true,
          user: { ...FACULTY_PRESET },
          loginTimestamp: new Date().toISOString(),
          token: 'CAS-IIITM-TEST-FAC',
        });
      });

      stored = getStoredSession();
      assert.ok(stored);
      assert.equal(stored.user.role, 'faculty');
      assert.equal(stored.user.identifier, 'FAC-CS-108');

      await act(async () => {
        root.unmount();
      });
    });

    it('1.3 Concurrently firing multiple login calls resolves deterministically without state corruption', async () => {
      const container = doc.createElement('div');
      const root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(App));
      });

      const onLoginSuccess = findFiberProp(container.childNodes[0], 'onLoginSuccess');

      // Simulate 20 rapid overlapping login dispatches
      await act(async () => {
        const dispatches: Promise<void>[] = [];
        for (let i = 0; i < 20; i++) {
          dispatches.push(
            (async () => {
              onLoginSuccess({
                isAuthenticated: true,
                user: i % 2 === 0 ? { ...STUDENT_PRESET } : { ...FACULTY_PRESET },
                loginTimestamp: new Date().toISOString(),
                token: `CAS-IIITM-BURST-${i}`,
              });
            })()
          );
        }
        await Promise.all(dispatches);
      });

      // Confirm final state is valid authenticated session
      const stored = getStoredSession();
      assert.ok(stored !== null);
      assert.equal(stored.isAuthenticated, true);
      assert.ok(stored.token.startsWith('CAS-IIITM-BURST-'));

      const headerEl = findElementByTag(container, 'HEADER');
      assert.ok(headerEl);

      await act(async () => {
        root.unmount();
      });
    });
  });

  // ==========================================================================
  // Suite 2: StorageEvent Cross-Tab Synchronization & Drawer Dismissal
  // ==========================================================================
  describe('Suite 2: StorageEvent Cross-Tab Synchronization & Mobile Drawer Dismissal', () => {
    it('2.1 External tab clearing sputnik_auth_session instantly unmounts application shell to LoginView', async () => {
      // Pre-seed authenticated session
      saveSession({
        isAuthenticated: true,
        user: { ...STUDENT_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-SESSION-1',
      });

      const container = doc.createElement('div');
      const root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(App));
      });

      // Confirm initially authenticated
      assert.ok(findElementByTag(container, 'HEADER'), 'App Shell HEADER must be present');
      assert.equal(findElementByTag(container, 'FOOTER'), null, 'LoginView FOOTER must not be present');

      // External tab clears session
      clearSession();

      // Dispatch StorageEvent
      await act(async () => {
        for (const fn of listeners['storage'] || []) {
          fn({
            key: 'sputnik_auth_session',
            oldValue: '...',
            newValue: null,
            storageArea: mockStorage,
          });
        }
      });

      // Confirm active app instantly unmounted and LoginView is active
      assert.equal(findElementByTag(container, 'HEADER'), null, 'App Shell HEADER must be unmounted');
      assert.ok(findElementByTag(container, 'FOOTER'), 'LoginView FOOTER must now be present');

      await act(async () => {
        root.unmount();
      });
    });

    it('2.2 External tab clearing sputnik_auth_session closes the mobile drawer', async () => {
      win.innerWidth = 375; // Mobile screen

      saveSession({
        isAuthenticated: true,
        user: { ...STUDENT_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-SESSION-DRAWER',
      });

      const container = doc.createElement('div');
      const root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(App));
      });

      // Drawer initially closed
      assert.equal(findElementByAriaLabel(container, 'Navigation Menu'), null);

      // Open drawer via mobile hamburger button
      const hamburgerBtn = findElementByAriaLabel(container, 'Open navigation menu');
      assert.ok(hamburgerBtn, 'Mobile hamburger button must be present at 375px');

      const propsKey = Object.keys(hamburgerBtn).find((k) => k.startsWith('__reactProps$'));
      const btnProps = hamburgerBtn[propsKey!];

      await act(async () => {
        btnProps.onClick();
      });

      // Drawer is now open
      assert.ok(
        findElementByAriaLabel(container, 'Navigation Menu'),
        'Navigation Menu drawer must be open'
      );

      // Simulate external tab clearing session
      clearSession();
      await act(async () => {
        for (const fn of listeners['storage'] || []) {
          fn({
            key: 'sputnik_auth_session',
            oldValue: '...',
            newValue: null,
            storageArea: mockStorage,
          });
        }
      });

      // Verify drawer is closed/unmounted and view is LoginView
      assert.equal(
        findElementByAriaLabel(container, 'Navigation Menu'),
        null,
        'Navigation Menu drawer must be closed after storage clear'
      );
      assert.ok(findElementByTag(container, 'FOOTER'), 'Must be redirected to LoginView');

      await act(async () => {
        root.unmount();
      });
    });

    it('2.3 StorageEvent with unrelated storage keys does not disrupt active session or close drawer', async () => {
      win.innerWidth = 375;

      saveSession({
        isAuthenticated: true,
        user: { ...STUDENT_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-SESSION-SAFE',
      });

      const container = doc.createElement('div');
      const root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(App));
      });

      // Open mobile drawer
      const hamburgerBtn = findElementByAriaLabel(container, 'Open navigation menu');
      const propsKey = Object.keys(hamburgerBtn).find((k) => k.startsWith('__reactProps$'));
      await act(async () => {
        hamburgerBtn[propsKey!].onClick();
      });
      assert.ok(findElementByAriaLabel(container, 'Navigation Menu'));

      // Fire storage event for unrelated keys
      const unrelatedKeys = ['sputnik_backend_url', 'theme', 'user_preference', 'analytics_id'];
      for (const k of unrelatedKeys) {
        await act(async () => {
          for (const fn of listeners['storage'] || []) {
            fn({
              key: k,
              oldValue: 'val1',
              newValue: 'val2',
              storageArea: mockStorage,
            });
          }
        });

        // Drawer and session MUST remain open and intact
        assert.ok(
          findElementByAriaLabel(container, 'Navigation Menu'),
          `Drawer closed unexpectedly on unrelated key: ${k}`
        );
        assert.ok(
          findElementByTag(container, 'HEADER'),
          `App shell unmounted unexpectedly on unrelated key: ${k}`
        );
      }

      await act(async () => {
        root.unmount();
      });
    });

    it('2.4 StorageEvent with external session update dynamically syncs user persona without unmounting', async () => {
      saveSession({
        isAuthenticated: true,
        user: { ...STUDENT_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-SESSION-STD',
      });

      const container = doc.createElement('div');
      const root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(App));
      });

      assert.ok(findElementByTag(container, 'HEADER'));

      // External tab updates session to Faculty
      saveSession({
        isAuthenticated: true,
        user: { ...FACULTY_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-SESSION-FAC',
      });

      await act(async () => {
        for (const fn of listeners['storage'] || []) {
          fn({
            key: 'sputnik_auth_session',
            oldValue: '...',
            newValue: JSON.stringify(getStoredSession()),
            storageArea: mockStorage,
          });
        }
      });

      // Verify app remains mounted and session updated to Faculty
      assert.ok(findElementByTag(container, 'HEADER'), 'App Shell must remain mounted');
      const headerEl = findElementByTag(container, 'HEADER');
      const userSession = findFiberProp(headerEl, 'userSession');
      assert.equal(userSession.user.role, 'faculty');
      assert.equal(userSession.user.identifier, 'FAC-CS-108');

      await act(async () => {
        root.unmount();
      });
    });

    it('2.5 Adversarial Finding: StorageEvent key:null (dispatched on localStorage.clear()) does not trigger unmount in App.tsx', async () => {
      // NOTE: WHATWG Web Storage standard dictates that when localStorage.clear() is invoked,
      // a StorageEvent is fired with key: null.
      // In App.tsx:
      //   if (e.key === 'sputnik_auth_session') { ... }
      // This adversarial test empirically proves that e.key: null is ignored by App.tsx.

      saveSession({
        isAuthenticated: true,
        user: { ...STUDENT_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-SESSION-NULL-KEY',
      });

      const container = doc.createElement('div');
      const root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(App));
      });

      assert.ok(findElementByTag(container, 'HEADER'), 'App Shell initially mounted');

      // External tab runs localStorage.clear(), leaving storage completely empty
      mockStorage.clear();
      assert.equal(mockStorage.getItem(STORAGE_KEY), null);

      // Browser dispatches StorageEvent with key: null
      await act(async () => {
        for (const fn of listeners['storage'] || []) {
          fn({
            key: null,
            oldValue: null,
            newValue: null,
            storageArea: mockStorage,
          });
        }
      });

      // EMPIRICAL CONFIRMATION: App.tsx did NOT unmount because e.key !== 'sputnik_auth_session'
      const isStillMounted = Boolean(findElementByTag(container, 'HEADER'));
      assert.equal(
        isStillMounted,
        true,
        'Confirmed limitation: StorageEvent with key:null leaves App Shell mounted'
      );

      await act(async () => {
        root.unmount();
      });
    });
  });

  // ==========================================================================
  // Suite 3: URL Parameter Deep-Linking & Preservation Across Login Transition
  // ==========================================================================
  describe('Suite 3: URL Parameter Deep-Linking & Preservation Across Login Transition', () => {
    it('3.1 Deep-link ?view=feedback is preserved across login transition to render FeedbackCorpusView', async () => {
      win.location.search = '?view=feedback';

      const container = doc.createElement('div');
      const root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(App));
      });

      // Initially on LoginView
      assert.ok(findElementByTag(container, 'FOOTER'), 'Must render LoginView initially');

      // User performs login
      const onLoginSuccess = findFiberProp(container.childNodes[0], 'onLoginSuccess');
      await act(async () => {
        onLoginSuccess({
          isAuthenticated: true,
          user: { ...STUDENT_PRESET },
          loginTimestamp: new Date().toISOString(),
          token: 'CAS-IIITM-FEEDBACK-2026',
        });
      });

      // Verify App Shell is active
      assert.ok(findElementByTag(container, 'HEADER'), 'App Shell must be active');

      // Verify activeTab on Header is 'feedback'
      const headerEl = findElementByTag(container, 'HEADER');
      const activeTab = findFiberProp(headerEl, 'activeTab');
      assert.equal(
        activeTab,
        'feedback',
        'activeTab must be preserved as feedback across login transition'
      );

      // Verify main container rendered FeedbackCorpusView
      const mainEl = findElementByTag(container, 'MAIN');
      assert.ok(mainEl);
      assert.ok(mainEl.childNodes.length > 0, 'Main container must render FeedbackCorpusView');

      await act(async () => {
        root.unmount();
      });
    });

    it('3.2 Deep-link ?view=navigation is preserved across login transition to render WalkGuideView', async () => {
      win.location.search = '?view=navigation';

      const container = doc.createElement('div');
      const root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(App));
      });

      const onLoginSuccess = findFiberProp(container.childNodes[0], 'onLoginSuccess');
      await act(async () => {
        onLoginSuccess({
          isAuthenticated: true,
          user: { ...FACULTY_PRESET },
          loginTimestamp: new Date().toISOString(),
          token: 'CAS-IIITM-NAV-2026',
        });
      });

      const headerEl = findElementByTag(container, 'HEADER');
      const activeTab = findFiberProp(headerEl, 'activeTab');
      assert.equal(
        activeTab,
        'navigation',
        'activeTab must be preserved as navigation across login transition'
      );

      await act(async () => {
        root.unmount();
      });
    });

    it('3.3 Deep-link ?init=1 displays SystemInitModal overlay upon login transition', async () => {
      win.location.search = '?init=1';

      const container = doc.createElement('div');
      const root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(App));
      });

      const onLoginSuccess = findFiberProp(container.childNodes[0], 'onLoginSuccess');
      await act(async () => {
        onLoginSuccess({
          isAuthenticated: true,
          user: { ...STUDENT_PRESET },
          loginTimestamp: new Date().toISOString(),
          token: 'CAS-IIITM-INIT-2026',
        });
      });

      // In App.tsx:
      //   <SystemInitModal isOpen={showInitModal} ... />
      // When isOpen is true, SystemInitModal renders a top-level div with fixed inset-0
      const rootDiv = container.childNodes[0] as any;
      const hasModalDiv = rootDiv?.childNodes?.some((c: any) =>
        c.attributes?.class?.includes('fixed inset-0')
      );
      assert.equal(hasModalDiv, true, 'SystemInitModal overlay must be open when ?init=1 is supplied');

      await act(async () => {
        root.unmount();
      });
    });

    it('3.4 Adversarial URL probing: injection strings on ?view= fall back safely to default chat tab', async () => {
      const maliciousViews = [
        '<script>alert(1)</script>',
        'admin',
        '../../../etc/passwd',
        'null',
        'undefined',
        '__proto__',
        'console.log',
        'DELETE',
      ];

      for (const view of maliciousViews) {
        win.location.search = `?view=${encodeURIComponent(view)}`;

        const container = doc.createElement('div');
        const root = createRoot(container);

        await act(async () => {
          root.render(React.createElement(App));
        });

        const onLoginSuccess = findFiberProp(container.childNodes[0], 'onLoginSuccess');
        await act(async () => {
          onLoginSuccess({
            isAuthenticated: true,
            user: { ...STUDENT_PRESET },
            loginTimestamp: new Date().toISOString(),
            token: 'CAS-IIITM-TEST-2026',
          });
        });

        const headerEl = findElementByTag(container, 'HEADER');
        const activeTab = findFiberProp(headerEl, 'activeTab');
        assert.equal(
          activeTab,
          'chat',
          `Malicious view '${view}' must fall back to default 'chat'`
        );

        await act(async () => {
          root.unmount();
        });
      }
    });

    it('3.5 Adversarial URL probing: non-1 values on ?init= do not trigger modal auto-open', async () => {
      const nonOneValues = ['0', 'true', 'yes', '2', '-1', 'null', 'init=1&init=0'];

      for (const val of nonOneValues) {
        win.location.search = `?init=${encodeURIComponent(val)}`;

        const container = doc.createElement('div');
        const root = createRoot(container);

        await act(async () => {
          root.render(React.createElement(App));
        });

        const onLoginSuccess = findFiberProp(container.childNodes[0], 'onLoginSuccess');
        await act(async () => {
          onLoginSuccess({
            isAuthenticated: true,
            user: { ...STUDENT_PRESET },
            loginTimestamp: new Date().toISOString(),
            token: 'CAS-IIITM-TEST-2026',
          });
        });

        const rootDiv = container.childNodes[0] as any;
        const hasModalDiv = rootDiv?.childNodes?.some((c: any) =>
          c.attributes?.class?.includes('fixed inset-0')
        );
        assert.equal(
          hasModalDiv,
          false,
          `Non-1 init value '${val}' must not trigger modal auto-open`
        );

        await act(async () => {
          root.unmount();
        });
      }
    });
  });

  // ==========================================================================
  // Suite 4: Storage Tampering & Malicious Payload Infiltration
  // ==========================================================================
  describe('Suite 4: Storage Tampering & Malicious Payload Infiltration', () => {
    it('4.1 Injecting { isAuthenticated: false } purges storage and renders LoginView', async () => {
      // Inject tampering payload
      mockStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          isAuthenticated: false,
          user: { ...STUDENT_PRESET },
          token: 'CAS-IIITM-FORGED',
          loginTimestamp: new Date().toISOString(),
        })
      );

      const container = doc.createElement('div');
      const root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(App));
      });

      // App must reject and render LoginView
      assert.ok(findElementByTag(container, 'FOOTER'), 'LoginView FOOTER must be present');
      assert.equal(findElementByTag(container, 'HEADER'), null, 'App Shell must be blocked');

      // Confirms storage was purged
      assert.equal(mockStorage.getItem(STORAGE_KEY), null);

      await act(async () => {
        root.unmount();
      });
    });

    it('4.2 Injecting malformed / corrupted JSON purges storage without throwing and renders LoginView', async () => {
      const badJsonPayloads = [
        '{ isAuthenticated: true, user: ',
        '<<< XML NOT JSON >>>',
        'undefined',
        'NaN',
        '{"token": "CAS-1", "user": {"id": "std_1", ',
      ];

      for (const bad of badJsonPayloads) {
        mockStorage.setItem(STORAGE_KEY, bad);

        const container = doc.createElement('div');
        const root = createRoot(container);

        await act(async () => {
          root.render(React.createElement(App));
        });

        assert.ok(findElementByTag(container, 'FOOTER'), `Failed to render LoginView on bad JSON: ${bad}`);
        assert.equal(mockStorage.getItem(STORAGE_KEY), null, `Storage was not purged for bad JSON: ${bad}`);

        await act(async () => {
          root.unmount();
        });
      }
    });

    it('4.3 Injecting non-object primitives (strings, numbers, booleans, arrays) purges storage', async () => {
      const primitives = ['"string_token"', '12345', 'true', 'false', 'null', '[]'];

      for (const prim of primitives) {
        mockStorage.setItem(STORAGE_KEY, prim);

        const container = doc.createElement('div');
        const root = createRoot(container);

        await act(async () => {
          root.render(React.createElement(App));
        });

        assert.ok(findElementByTag(container, 'FOOTER'), `Failed to render LoginView on primitive: ${prim}`);
        assert.equal(mockStorage.getItem(STORAGE_KEY), null);

        await act(async () => {
          root.unmount();
        });
      }
    });

    it('4.4 Injecting valid JSON with missing critical schema fields purges storage', async () => {
      const partials = [
        // Missing token
        { isAuthenticated: true, user: { ...STUDENT_PRESET }, loginTimestamp: '2026-01-01' },
        // Empty token
        { isAuthenticated: true, user: { ...STUDENT_PRESET }, token: '', loginTimestamp: '2026-01-01' },
        // Missing loginTimestamp
        { isAuthenticated: true, user: { ...STUDENT_PRESET }, token: 'CAS-1' },
        // Missing user.id
        { isAuthenticated: true, token: 'CAS-1', loginTimestamp: '2026-01-01', user: { role: 'student', identifier: '2023BCS-042', email: 'a@iiitm.ac.in' } },
        // Missing user.identifier
        { isAuthenticated: true, token: 'CAS-1', loginTimestamp: '2026-01-01', user: { id: 's1', role: 'student', email: 'a@iiitm.ac.in' } },
        // Missing user.email
        { isAuthenticated: true, token: 'CAS-1', loginTimestamp: '2026-01-01', user: { id: 's1', role: 'student', identifier: '2023BCS-042' } },
      ];

      for (const partial of partials) {
        mockStorage.setItem(STORAGE_KEY, JSON.stringify(partial));

        const container = doc.createElement('div');
        const root = createRoot(container);

        await act(async () => {
          root.render(React.createElement(App));
        });

        assert.ok(
          findElementByTag(container, 'FOOTER'),
          `Failed to reject partial schema: ${JSON.stringify(partial)}`
        );
        assert.equal(mockStorage.getItem(STORAGE_KEY), null);

        await act(async () => {
          root.unmount();
        });
      }
    });

    it('4.5 Injecting unauthorized persona role (admin/root) purges storage and renders LoginView', async () => {
      const unauthorizedRoles = ['admin', 'root', 'superuser', 'guest', 'moderator'];

      for (const role of unauthorizedRoles) {
        mockStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            isAuthenticated: true,
            token: 'CAS-IIITM-ESCALATION',
            loginTimestamp: new Date().toISOString(),
            user: {
              id: 'usr_exploit',
              role,
              identifier: 'ROOT-001',
              email: 'root@iiitm.ac.in',
            },
          })
        );

        const container = doc.createElement('div');
        const root = createRoot(container);

        await act(async () => {
          root.render(React.createElement(App));
        });

        assert.ok(
          findElementByTag(container, 'FOOTER'),
          `Failed to reject unauthorized role: ${role}`
        );
        assert.equal(mockStorage.getItem(STORAGE_KEY), null);

        await act(async () => {
          root.unmount();
        });
      }
    });

    it('4.6 Dynamic runtime tampering: external tab overwrites active session with corrupt JSON triggers instant unmount', async () => {
      // 1. Initial valid authenticated session
      saveSession({
        isAuthenticated: true,
        user: { ...STUDENT_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-VALID-2026',
      });

      const container = doc.createElement('div');
      const root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(App));
      });

      assert.ok(findElementByTag(container, 'HEADER'), 'App Shell mounted initially');

      // 2. Attacker overwrites storage with corrupted JSON in browser console
      mockStorage.setItem(STORAGE_KEY, '{ corrupt_forged_session: ');

      // 3. StorageEvent fires
      await act(async () => {
        for (const fn of listeners['storage'] || []) {
          fn({
            key: 'sputnik_auth_session',
            oldValue: '...',
            newValue: '{ corrupt_forged_session: ',
            storageArea: mockStorage,
          });
        }
      });

      // 4. Active app must unmount immediately and return to LoginView
      assert.equal(findElementByTag(container, 'HEADER'), null, 'App Shell must unmount on corrupted storage');
      assert.ok(findElementByTag(container, 'FOOTER'), 'LoginView must render on corrupted storage');
      assert.equal(mockStorage.getItem(STORAGE_KEY), null, 'Corrupted storage must be purged');

      await act(async () => {
        root.unmount();
      });
    });

    it('4.7 Malicious prototype pollution payload in storage is parsed safely without polluting Object prototype', async () => {
      const maliciousPayload = JSON.stringify({
        __proto__: { isAdmin: true, bypassAuth: true },
        constructor: { prototype: { isSuperUser: true } },
        isAuthenticated: true,
        user: { ...STUDENT_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-TEST-2026',
      });

      mockStorage.setItem(STORAGE_KEY, maliciousPayload);

      const container = doc.createElement('div');
      const root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(App));
      });

      // Verify prototype pollution was safely neutralized
      assert.equal((Object.prototype as any).isAdmin, undefined);
      assert.equal((Object.prototype as any).bypassAuth, undefined);
      assert.equal((Object.prototype as any).isSuperUser, undefined);
      assert.equal(({} as any).isAdmin, undefined);

      await act(async () => {
        root.unmount();
      });
    });
  });

  // ==========================================================================
  // Suite 5: Viewport Resize & Event Listener Lifecycle Cleanup
  // ==========================================================================
  describe('Suite 5: Viewport Resize & Event Listener Lifecycle Cleanup', () => {
    it('5.1 Mobile drawer auto-dismisses when window resizes from mobile (<768px) to desktop (>=768px)', async () => {
      win.innerWidth = 400; // Mobile screen

      saveSession({
        isAuthenticated: true,
        user: { ...STUDENT_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-RESIZE-2026',
      });

      const container = doc.createElement('div');
      const root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(App));
      });

      // Open drawer on mobile
      const hamburgerBtn = findElementByAriaLabel(container, 'Open navigation menu');
      const propsKey = Object.keys(hamburgerBtn).find((k) => k.startsWith('__reactProps$'));
      await act(async () => {
        hamburgerBtn[propsKey!].onClick();
      });
      assert.ok(findElementByAriaLabel(container, 'Navigation Menu'), 'Drawer must be open on mobile');

      // User rotates or resizes window to desktop (1024px)
      win.innerWidth = 1024;
      await act(async () => {
        for (const fn of listeners['resize'] || []) {
          fn();
        }
      });

      // Verify drawer auto-dismissed
      assert.equal(
        findElementByAriaLabel(container, 'Navigation Menu'),
        null,
        'Drawer must auto-dismiss on desktop resize'
      );

      await act(async () => {
        root.unmount();
      });
    });

    it('5.2 Event listener cleanup: unmounting App cleanly removes storage and resize listeners', async () => {
      saveSession({
        isAuthenticated: true,
        user: { ...STUDENT_PRESET },
        loginTimestamp: new Date().toISOString(),
        token: 'CAS-IIITM-CLEANUP-2026',
      });

      const container = doc.createElement('div');
      const root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(App));
      });

      assert.equal(listeners['storage']?.length, 1, 'Storage listener must be registered');
      assert.equal(listeners['resize']?.length, 1, 'Resize listener must be registered');

      // Unmount App
      await act(async () => {
        root.unmount();
      });

      // Verify all listeners removed
      assert.equal(listeners['storage']?.length, 0, 'Storage listener must be cleaned up on unmount');
      assert.equal(listeners['resize']?.length, 0, 'Resize listener must be cleaned up on unmount');
    });
  });
});
