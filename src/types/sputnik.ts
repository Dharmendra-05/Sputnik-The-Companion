/**
 * Sputnik Data Contracts & Types
 * Matching ABV-IIITM Gwalior classical ML pipeline and FastAPI schemas
 */

export type MLIntentCategoryId = 0 | 1 | 2 | 3 | 4;

export type MLIntentCategoryName =
  | 'Academics & Curriculum'
  | 'Administration & Governance'
  | 'Admissions & Careers'
  | 'Campus Facilities & Hostels'
  | 'Events & Notices';

export interface RetrievedExcerpt {
  doc_id: string;
  category: MLIntentCategoryName | string;
  url: string;
  similarity_score: number;
  adjusted_score: number;
  text: string;
}

export interface ChatRequest {
  query: string;
  use_svm: boolean;
}

export interface ChatResponse {
  query: string;
  answer: string;
  category: MLIntentCategoryName | string;
  category_id: number;
  confidence: number;
  model_type: 'Multinomial Logistic Regression' | 'Calibrated Linear SVM';
  domain_boost_applied: boolean;
  is_low_confidence_fallback: boolean;
  sources: string[];
  retrieved_excerpts: RetrievedExcerpt[];
  probabilities: Record<MLIntentCategoryName, number>;
  latency_ms: number;
}

export type LandmarkCategory = 'gate' | 'academic' | 'admin' | 'hostel' | 'facility';

export interface LandmarkNode {
  id: string;
  name: string;
  shortLabel: string;
  category: LandmarkCategory;
  x: number;
  y: number;
  nodeCode: string; // e.g. NODE_01
  description: string;
}

export interface WalkwayEdge {
  from: string;
  to: string;
  distance: number; // in meters
  pathType: 'Perimeter avenue' | 'Paved walkway' | 'Garden path' | 'Athletic promenade' | 'Connecting corridor';
}

export interface TurnInstruction {
  step: number;
  fromName: string;
  toName: string;
  instructionText: string;
  distanceMeters: number;
  estimatedMinutes: number;
  pathTypeNote: string;
}

export interface NavigationResponse {
  origin: string;
  origin_name: string;
  destination: string;
  destination_name: string;
  distance_meters: number;
  estimated_minutes: number;
  path_nodes: string[];
  path_names: string[];
  instructions: TurnInstruction[];
  legs_count: number;
  paved_percentage: number;
  shade_factor_percentage: number;
  elevation_delta_m: number;
  execution_ms: number;
}

export interface HotspotContact {
  id: string;
  title: string;
  office: string;
  location: string;
  timing: string;
  contact: string;
  scope: string;
}

export type FeedbackType =
  | 'wrong_badge'
  | 'missing_link'
  | 'grassroot_update'
  | 'route_correction';

export interface FeedbackSubmission {
  id: string;
  feedbackType: FeedbackType;
  domain?: MLIntentCategoryName;
  query: string;
  explanation: string;
  referenceUrl?: string;
  timestamp: string;
}

export interface HealthResponse {
  status: string;
  model_ready: boolean;
  dataset_samples: number;
  corpus_passages: number;
  landmarks_count: number;
  model_type: string;
}

export interface BackendStatus {
  isConnected: boolean;
  url: string;
  latencyMs?: number;
  details?: HealthResponse;
  lastChecked?: Date;
  error?: string;
}

// ==========================================
// Authentication & User Persona Data Contracts
// ==========================================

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

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export interface MockAuthOptions {
  latencyMs?: number;
}

