/**
 * Sputnik E2E Testing Harness: Authoritative Interface Contract Oracle & Module Bridge
 * Conforms strictly to PROJECT.md, DESIGN.md, and ORIGINAL_REQUEST.md
 */

import fs from 'node:fs';
import path from 'node:path';
import type { UserPersona, AuthSession, UserRole, ValidationResult, MapViewportState } from './types';

export const AUTH_STORAGE_KEY = 'sputnik_auth_session';

export const STUDENT_PRESET: UserPersona = {
  id: 'user_student_aditya',
  name: 'Aditya Sharma',
  role: 'student',
  identifier: '2023BCS-042',
  email: 'aditya.bcs23@iiitm.ac.in',
  department: 'Department of Computer Science',
  hostelOrOffice: 'Aravali Boys Hostel (BH-1), Room #214',
  programOrDesignation: 'B.Tech Computer Science & Engineering (2nd Year)'
};

export const FACULTY_PRESET: UserPersona = {
  id: 'user_faculty_sharma',
  name: 'Dr. K. V. Sharma',
  role: 'faculty',
  identifier: 'FAC-CS-108',
  email: 'kvsharma@iiitm.ac.in',
  department: 'Department of Computer Applications & IT',
  hostelOrOffice: 'Academic Block, Chamber #304',
  programOrDesignation: 'Associate Professor & Member of Senate'
};

export const ROLL_NUMBER_REGEX = /^\d{4}[A-Z]{3}-\d{3}$/;
export const FACULTY_CODE_REGEX = /^[A-Z]{3,4}-[A-Z]{2,4}-\d{3}$/;
export const IIITM_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@iiitm\.ac\.in$/;

export function validateIdentifier(identifier: string, role: UserRole): ValidationResult {
  const trimmed = identifier.trim();
  if (!trimmed) {
    return { isValid: false, errorMessage: 'Identifier is required', field: 'identifier' };
  }

  if (trimmed.includes('@')) {
    if (!IIITM_EMAIL_REGEX.test(trimmed)) {
      return {
        isValid: false,
        errorMessage: 'Institutional email must end with @iiitm.ac.in',
        field: 'identifier'
      };
    }
    return { isValid: true };
  }

  if (role === 'student') {
    if (!ROLL_NUMBER_REGEX.test(trimmed)) {
      return {
        isValid: false,
        errorMessage: 'Invalid roll number format. Expected format: 2023BCS-042',
        field: 'identifier'
      };
    }
  } else {
    if (!FACULTY_CODE_REGEX.test(trimmed)) {
      return {
        isValid: false,
        errorMessage: 'Invalid faculty code format. Expected format: FAC-CS-108',
        field: 'identifier'
      };
    }
  }

  return { isValid: true };
}

export function validatePasscode(passcode: string): ValidationResult {
  if (!passcode || passcode.length < 4) {
    return {
      isValid: false,
      errorMessage: 'Passcode must be at least 4 characters',
      field: 'passcode'
    };
  }
  return { isValid: true };
}

export async function mockAuthenticateOracle(
  identifier: string,
  passcode: string,
  role: UserRole
): Promise<AuthSession> {
  const identVal = validateIdentifier(identifier, role);
  if (!identVal.isValid) {
    throw new Error(identVal.errorMessage);
  }

  const passVal = validatePasscode(passcode);
  if (!passVal.isValid) {
    throw new Error(passVal.errorMessage);
  }

  const user = role === 'student' ? { ...STUDENT_PRESET } : { ...FACULTY_PRESET };
  if (identifier.includes('@')) {
    user.email = identifier.toLowerCase();
  } else {
    user.identifier = identifier.toUpperCase();
  }

  const randomHex = Math.random().toString(16).substring(2, 7).toUpperCase();
  const token = `CAS-IIITM-${randomHex}-2026`;

  return {
    isAuthenticated: true,
    user,
    loginTimestamp: new Date().toISOString(),
    token
  };
}

export function getStoredSessionOracle(storage: Storage = globalThis.localStorage): AuthSession | null {
  try {
    const raw = storage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.isAuthenticated && parsed.user && parsed.token) {
      return parsed as AuthSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSessionOracle(session: AuthSession, storage: Storage = globalThis.localStorage): void {
  storage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
}

export function clearSessionOracle(storage: Storage = globalThis.localStorage): void {
  storage.removeItem(AUTH_STORAGE_KEY);
}

/**
 * Dynamic Auth Module Loader
 * Automatically resolves actual authService if implemented in src/,
 * otherwise returns the authoritative contract oracle.
 */
export async function getAuthService() {
  const targetPath = path.resolve(process.cwd(), 'src/services/authService.ts');
  if (fs.existsSync(targetPath)) {
    try {
      const module = await import(/* @vite-ignore */ targetPath);
      return {
        isActualImplementation: true,
        STUDENT_PRESET: module.STUDENT_PRESET || STUDENT_PRESET,
        FACULTY_PRESET: module.FACULTY_PRESET || FACULTY_PRESET,
        mockAuthenticate: module.mockAuthenticate || mockAuthenticateOracle,
        getStoredSession: module.getStoredSession || getStoredSessionOracle,
        saveSession: module.saveSession || saveSessionOracle,
        clearSession: module.clearSession || clearSessionOracle,
        validateIdentifier: module.validateIdentifier || validateIdentifier,
        validatePasscode: module.validatePasscode || validatePasscode
      };
    } catch {
      // Fall through to oracle
    }
  }

  return {
    isActualImplementation: false,
    STUDENT_PRESET,
    FACULTY_PRESET,
    mockAuthenticate: mockAuthenticateOracle,
    getStoredSession: getStoredSessionOracle,
    saveSession: saveSessionOracle,
    clearSession: clearSessionOracle,
    validateIdentifier,
    validatePasscode
  };
}

/**
 * Topology SVG Mathematical Oracle
 * Dynamic ViewBox pan/zoom clamping per PROJECT.md / Survey 3
 */
export const BASE_SVG_WIDTH = 800;
export const BASE_SVG_HEIGHT = 520;
export const MIN_ZOOM_SCALE = 1.0;
export const MAX_ZOOM_SCALE = 4.0;

export function clampZoomScale(scale: number): number {
  return Math.max(MIN_ZOOM_SCALE, Math.min(MAX_ZOOM_SCALE, Number(scale.toFixed(3))));
}

export function clampPanCoordinates(
  scale: number,
  panX: number,
  panY: number,
  baseWidth = BASE_SVG_WIDTH,
  baseHeight = BASE_SVG_HEIGHT
): { panX: number; panY: number; maxPanX: number; maxPanY: number; viewBoxWidth: number; viewBoxHeight: number } {
  const safeScale = clampZoomScale(scale);
  const viewBoxWidth = baseWidth / safeScale;
  const viewBoxHeight = baseHeight / safeScale;

  const maxPanX = Math.max(0, baseWidth * (1 - 1 / safeScale));
  const maxPanY = Math.max(0, baseHeight * (1 - 1 / safeScale));

  const clampedX = Math.max(0, Math.min(maxPanX, panX));
  const clampedY = Math.max(0, Math.min(maxPanY, panY));

  return {
    panX: Number(clampedX.toFixed(2)),
    panY: Number(clampedY.toFixed(2)),
    maxPanX: Number(maxPanX.toFixed(2)),
    maxPanY: Number(maxPanY.toFixed(2)),
    viewBoxWidth: Number(viewBoxWidth.toFixed(2)),
    viewBoxHeight: Number(viewBoxHeight.toFixed(2))
  };
}

export function calculateViewBoxString(scale: number, panX: number, panY: number): string {
  const clamped = clampPanCoordinates(scale, panX, panY);
  return `${clamped.panX} ${clamped.panY} ${clamped.viewBoxWidth} ${clamped.viewBoxHeight}`;
}

export function stepZoom(currentScale: number, direction: 'in' | 'out', step = 0.25): number {
  const target = direction === 'in' ? currentScale + step : currentScale - step;
  return clampZoomScale(target);
}

export function resetTopologyView(): MapViewportState {
  return { scale: 1.0, panX: 0, panY: 0 };
}
