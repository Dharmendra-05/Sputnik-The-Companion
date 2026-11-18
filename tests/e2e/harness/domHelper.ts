/**
 * Sputnik E2E Testing Harness: Mock DOM, Storage & Viewport Simulation Helpers
 */

export class MockStorage implements Storage {
  private store: Map<string, string> = new Map();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null;
  }

  key(index: number): string | null {
    const keys = Array.from(this.store.keys());
    return keys[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
}

export function setupMockStorage(): MockStorage {
  const mockStorage = new MockStorage();
  mockStorage.setItem('sputnik_backend_url', 'http://localhost:8000');
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    writable: true,
    configurable: true
  });
  if (typeof (globalThis as any).window === 'undefined') {
    (globalThis as any).window = {
      localStorage: mockStorage,
      location: { origin: 'http://localhost:3000' }
    };
  } else {
    (globalThis as any).window.localStorage = mockStorage;
  }
  return mockStorage;
}

export interface ViewportMetrics {
  width: number;
  height: number;
  isMobileNav: boolean;          // width < 768px
  isCompactModelSwitcher: boolean; // width < 640px
  isMobileWalkLayout: boolean;    // width < 1024px
  isSingleColumnUtility: boolean; // 768px container
  isCompactMobile: boolean;       // width <= 390px
  safeAreaTop: number;
  safeAreaBottom: number;
}

export function simulateViewport(width: number, height: number): ViewportMetrics {
  return {
    width,
    height,
    isMobileNav: width < 768,
    isCompactModelSwitcher: width < 640,
    isMobileWalkLayout: width < 1024,
    isSingleColumnUtility: width <= 768,
    isCompactMobile: width <= 390,
    safeAreaTop: height >= 800 ? 47 : 20, // simulate iPhone notch/island vs SE
    safeAreaBottom: height >= 800 ? 34 : 0
  };
}

export function calculatePinchScale(
  pinchStartDist: number,
  currentDist: number,
  initialScale: number,
  minScale = 1.0,
  maxScale = 4.0
): number {
  if (pinchStartDist <= 0) return initialScale;
  const rawScale = initialScale * (currentDist / pinchStartDist);
  return Math.max(minScale, Math.min(maxScale, Number(rawScale.toFixed(3))));
}

export function calculatePanShift(
  dragDeltaX: number,
  dragDeltaY: number,
  currentScale: number,
  containerWidth: number,
  containerHeight: number,
  baseWidth = 800,
  baseHeight = 520
): { shiftSvgX: number; shiftSvgY: number } {
  const viewBoxWidth = baseWidth / currentScale;
  const viewBoxHeight = baseHeight / currentScale;

  const shiftSvgX = -dragDeltaX * (viewBoxWidth / containerWidth);
  const shiftSvgY = -dragDeltaY * (viewBoxHeight / containerHeight);

  return { shiftSvgX, shiftSvgY };
}
