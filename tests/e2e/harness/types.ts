/**
 * Sputnik E2E Testing Harness: Data Contracts & Type Definitions
 * Derived directly from PROJECT.md, DESIGN.md, and ORIGINAL_REQUEST.md
 */

import type {
  MLIntentCategoryName,
  NavigationResponse,
  FeedbackSubmission,
  LandmarkNode
} from '../../../src/types/sputnik';

export type UserRole = 'student' | 'faculty';

export interface UserPersona {
  id: string;
  name: string;
  role: UserRole;
  identifier: string; // Roll number (e.g. 2023BCS-042) or Faculty code (e.g. FAC-CS-108)
  email: string;      // e.g. aditya.bcs23@iiitm.ac.in
  department: string;
  hostelOrOffice: string;
  programOrDesignation: string;
}

export interface AuthSession {
  isAuthenticated: boolean;
  user: UserPersona;
  loginTimestamp: string;
  token: string;
}

export type ActiveTab = 'chat' | 'navigation' | 'feedback';

export interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onOpenSystemInit?: () => void;
  userSession?: AuthSession | null;
  onLogout?: () => void;
}

export interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onOpenSystemInit?: () => void;
  userSession?: AuthSession | null;
  onLogout?: () => void;
}

export interface TopologyMapSVGProps {
  navigationResult?: NavigationResponse | null;
  onSelectOrigin: (landmarkId: string) => void;
  onSelectDestination: (landmarkId: string) => void;
  onResetView?: () => void;
  activeStep?: number | null;
  onStepSelect?: (step: number) => void;
}

export interface MapViewportState {
  scale: number; // 1.0 to 4.0
  panX: number;  // 0 to maxPanX
  panY: number;  // 0 to maxPanY
}

export interface TouchPointer {
  pointerId: number;
  clientX: number;
  clientY: number;
}

export interface ValidationResult {
  isValid: boolean;
  errorMessage?: string;
  field?: 'identifier' | 'passcode' | 'role';
}
