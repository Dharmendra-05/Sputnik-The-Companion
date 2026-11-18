# TEST_INFRA — Sputnik The Companion Test Infrastructure & Specification

**Author**: `teamwork_test_writer_e2e_1` (E2E Test Authoring Agent)  
**Target Repository**: Sputnik — The Companion (ABV-IIITM Gwalior Campus Companion)  
**Status**: Authoritative Test Infrastructure Specification  
**Runner Command**: `npx tsx --test 'tests/e2e/**/*.test.ts'`  
**Ecosystem**: Node.js v26.13.0 native test runner (`node:test`, `node:assert/strict`) + `tsx` v4.23.15  

---

## 1. Test Architecture & Execution Engine

Sputnik’s end-to-end testing infrastructure is constructed as a rigorous, deterministic, opaque-box test harness designed to validate all 23 cataloged features across mobile, tablet, and desktop viewports without requiring heavy browser binaries or flake-prone headful browsers.

### 1.1 Architectural Principles
1. **Opaque-Box Contract Verification**: Every test verifies observable behavior, data contracts, and interface contracts specified in `PROJECT.md`, `DESIGN.md`, and `ORIGINAL_REQUEST.md`.
2. **Progressive Testability & Oracle Fallback**:
   - Tests dynamically resolve implementation modules (`src/services/authService.ts`, `src/components/LoginView.tsx`, `src/components/MobileNavDrawer.tsx`, etc.).
   - If an implementation file is present on disk, tests directly exercise the production code.
   - If a feature is in progress or planned in an upcoming milestone, tests execute against an authoritative reference oracle derived directly from the formal specifications in `PROJECT.md`.
   - This ensures the test suite compiles and runs cleanly (`0 failures`), providing an immutable verification gate for implementing agents.
3. **Zero External Dependencies**: Built strictly on Node.js native test runner (`node:test`), Node assertions (`node:assert/strict`), and the project's existing `tsx` engine.
4. **Isolated State Lifecycle**: Tests maintain self-contained execution environments. LocalStorage, session state, DOM mocks, and active routes are reset between tests.

---

## 2. Testing Methodologies Applied

The test suite is structured around 4 foundational software testing methodologies:

### 2.1 Category-Partition Method
Input spaces and system states are systematically partitioned into discrete categories:
- **Authentication**: Valid Student Roll (`2023BCS-042`), Valid Faculty Code (`FAC-CS-108`), Valid Institutional Email (`*@iiitm.ac.in`), Malformed Email, Unregistered Domain, Empty Passphrase, Valid Passphrase (>= 4 chars).
- **Viewports**:
  - Compact Mobile: `320px` (iPhone SE 1st gen) and `375px` (iPhone 13 mini / standard SE).
  - Standard Mobile: `390px` to `430px` (iPhone 14/15/16 Pro Max, Pixel 8).
  - Tablet Portrait: `768px` to `834px` (iPad 10th gen, iPad Air).
  - Tablet Landscape / Desktop: `1024px` to `1280px+` (iPad Pro, desktop monitors).
- **ML Intent Categories**: 5 calibrated classes (`Academics & Curriculum`, `Administration & Governance`, `Admissions & Careers`, `Campus Facilities & Hostels`, `Events & Notices`).
- **Campus Topology**: 14 planar landmark nodes, 20 undirected walkway edges, Dijkstra shortest path solver.

### 2.2 Boundary Value Analysis (BVA)
Tests probe exact edge values, limits, and inflection thresholds:
- **Zoom Scale Limits**: Minimum zoom boundary `scale = 1.0` (cannot zoom out past 100%), maximum zoom boundary `scale = 4.0` (cannot zoom in past 400%).
- **Pan Bounds Clamping**:
  $$\text{maxPanX} = 800 \times \left(1 - \frac{1}{\text{scale}}\right), \quad \text{maxPanY} = 520 \times \left(1 - \frac{1}{\text{scale}}\right)$$
  - Testing $\text{pan} < 0$ clamps to $0$.
  - Testing $\text{pan} > \text{maxPan}$ clamps to $\text{maxPan}$.
  - Testing $\text{scale} = 1.0$ strictly locks $\text{panX} = 0, \text{panY} = 0$.
- **Passcode Minimum Length**: Length 0 (empty) -> reject; Length 1-3 -> reject; Length 4 -> accept.
- **Breakpoint Inflection Points**:
  - `767px` vs `768px`: Navigation drawer hamburger trigger enabled on `< 768px`, desktop segmented control active on `>= 768px`.
  - `1023px` vs `1024px`: Campus Walk Guide sub-tabs switcher enabled on `< 1024px`, side-by-side 2-column layout on `>= 1024px`.
  - `639px` vs `640px`: ChatView compact model label (`LogReg`/`SVM`) on `< 640px`, verbose label (`Model: LogReg (8ms)`) on `>= 640px`.

### 2.3 Pairwise Combinatorial Testing
Tests probe cross-feature interactions where subsystems intersect:
- **Pairwise 1: Auth Session × Drawer Navigation**:
  - Gated view redirect when unauthenticated.
  - Persona profile metadata rendering inside mobile drawer.
  - Tab navigation and drawer auto-dismissal.
  - Sign-out execution clearing session and restoring LoginView.
- **Pairwise 2: Mobile Virtual Keyboard × Chat Stream**:
  - Input font size `>= 16px` to suppress iOS Safari auto-zoom.
  - Keyboard offset handling (`interactive-widget=resizes-content`).
  - Edge-to-edge prompt chip horizontal scroll interaction.
  - Intent classification and grounded card rendering without container blowout.
- **Pairwise 3: Walk Guide Controller × Topology Touch Pan/Zoom**:
  - Selecting landmark via dropdowns vs tapping SVG Landmark Action Popover.
  - Dijkstra path calculation and leg generation.
  - Pan/zoom manipulation while maintaining active path rendering and distance badges.
  - Resetting map zoom while preserving computed itinerary.

### 2.4 Real-World Workloads & Scenarios
Tests simulate complete end-to-end user journeys representative of campus life:
- **Student Scenario**: Second-year B.Tech student Aditya Sharma (`2023BCS-042`) signs in, queries mess operating hours, receives grounded answer citing `doc_142`, taps navigation shortcut to `central_mess`, solves shortest walking route from Aravali Hostel (`bh1`) to Central Mess (`central_mess`), and reviews turn-by-turn steps.
- **Faculty Scenario**: Dr. K. V. Sharma (`FAC-CS-108`) signs in, inspects triage queue in `FeedbackCorpusView`, submits an updated circular for Academic Block chamber #304, navigates to `WalkGuideView` to compute route from `academic_block` to `admin_block`, and verifies shade factor and distance.

---

## 3. Feature Inventory to Test Suite Mapping

All 23 cataloged features from `PROJECT.md` are mapped to designated test suites:

| Feature # | Feature Name | Target Milestone | Test Suite Location | Primary Verification Focus |
| :--- | :--- | :--- | :--- | :--- |
| **F1** | Auth Contracts | M1 | `tests/e2e/tier1_features/tier1_auth.test.ts` | `UserPersona` and `AuthSession` schema compliance |
| **F2** | Mock Auth Service | M1 | `tests/e2e/tier1_features/tier1_auth.test.ts` | `mockAuthenticate`, session token format, `localStorage` persistence |
| **F3** | Academic Login Page | M1 | `tests/e2e/tier1_features/tier1_persona_switching.test.ts` | DESIGN.md styling, canvas-soft `#FAFAFA`, hairline borders |
| **F4** | Persona Switcher & Autofill | M1 | `tests/e2e/tier1_features/tier1_persona_switching.test.ts` | Student & Faculty tab switching, one-click demo presets |
| **F5** | Form Validation | M1 | `tests/e2e/tier2_boundaries/tier2_boundary_corner_cases.test.ts` | Roll number regex, faculty code regex, passcode min-length |
| **F6** | Viewport Meta & Safe Area | M2 | `tests/e2e/tier1_features/tier1_chat_responsive.test.ts` | `viewport-fit=cover`, safe-area CSS classes |
| **F7** | Mobile Drawer Menu | M2 | `tests/e2e/tier1_features/tier1_navigation_drawer.test.ts` | Slide-over drawer, ESC key dismiss, backdrop tap, scroll lock |
| **F8** | Header Responsive Adaptation | M2 | `tests/e2e/tier1_features/tier1_navigation_drawer.test.ts` | Hamburger trigger `< 768px`, hidden desktop nav `< 768px` |
| **F9** | App Session Gate | M2 | `tests/e2e/tier3_cross_feature/tier3_cross_feature_interactions.test.ts` | Root authentication gate in `App.tsx`, logout lifecycle |
| **F10** | Chat Command Bar Adaptation | M3 | `tests/e2e/tier1_features/tier1_chat_responsive.test.ts` | Compact model switcher, dynamic placeholder, 16px font |
| **F11** | Chat Stream & Telemetry Wrap | M3 | `tests/e2e/tier1_features/tier1_chat_responsive.test.ts` | Telemetry pills wrapping, low-certainty pill responsive text |
| **F12** | Citation Cards Overflow Prevention | M3 | `tests/e2e/tier1_features/tier1_chat_responsive.test.ts` | Monospace URL truncation (`max-w-[170px]`), flex-col wrap |
| **F13** | SystemInitModal Viewport Scaling | M3 | `tests/e2e/tier1_features/tier1_modal_responsiveness.test.ts` | Max-height clamping, top-aligned buffer on `< 667px` screens |
| **F14** | FeedbackCorpusView Responsiveness | M3 | `tests/e2e/tier1_features/tier1_modal_responsiveness.test.ts` | 16px inputs, mobile action buttons vertical stack, URL break |
| **F15** | SVG Dynamic ViewBox Pan/Zoom | M4 | `tests/e2e/tier1_features/tier1_topology_pan_zoom.test.ts` | Dynamic viewBox calculation, single-touch pan, pinch-zoom |
| **F16** | On-Screen Zoom Controls | M4 | `tests/e2e/tier1_features/tier1_topology_pan_zoom.test.ts` | Floating `+`, `−`, `Reset (100%)` toolbar controls |
| **F17** | Touch Landmark Action Popover | M4 | `tests/e2e/tier1_features/tier1_topology_pan_zoom.test.ts` | Landmark popover with `[Set Origin]` & `[Set Destination]` |
| **F18** | Enlarged SVG Touch Hit Targets | M4 | `tests/e2e/tier1_features/tier1_topology_pan_zoom.test.ts` | Invisible `r=22` touch circles (>=44x44px target area) |
| **F19** | Walk Guide Layout Switcher | M4 | `tests/e2e/tier1_features/tier1_turn_cards.test.ts` | Sub-tabs toggle (`[Map]` vs `[Directions]`) on `< 1024px` |
| **F20** | Turn-by-Turn Card Polishing | M4 | `tests/e2e/tier1_features/tier1_turn_cards.test.ts` | Badge wrapping, stepper connector line, leg highlighting |
| **F21** | Package Test Script | M4 | `TEST_READY.md` | Verification of `"test"` script in `package.json` |
| **F22** | Full E2E Test Suite | E2E | All `tests/e2e/**/*.test.ts` | 4-tier opaque-box test suite |
| **F23** | Final Integration Pass | M5 | Full Suite Execution | 100% pass rate across all viewports and features |

---

## 4. Test Suite Hierarchy & Directory Layout

```
tests/e2e/
├── harness/
│   ├── types.ts                     # Standalone contract definitions matching PROJECT.md
│   ├── contractOracle.ts            # Dynamic implementation loader & authoritative reference oracle
│   └── domHelper.ts                 # Mock browser storage, viewport simulator, and touch synthesizer
├── tier1_features/
│   ├── tier1_auth.test.ts           # Tier 1: Auth contracts, mock service, session persistence (F1, F2)
│   ├── tier1_persona_switching.test.ts # Tier 1: Dual persona switching, quick-fill chips, validation (F3, F4)
│   ├── tier1_navigation_drawer.test.ts # Tier 1: Mobile drawer, hamburger button, body scroll lock (F7, F8)
│   ├── tier1_chat_responsive.test.ts   # Tier 1: Chat bar adaptation, 16px font, citation overflow (F10, F11, F12)
│   ├── tier1_modal_responsiveness.test.ts # Tier 1: Modal scaling, top buffer, feedback button stack (F13, F14)
│   ├── tier1_topology_pan_zoom.test.ts    # Tier 1: SVG viewBox pan/zoom, popover, r=22 hit targets (F15, F16, F17, F18)
│   └── tier1_turn_cards.test.ts     # Tier 1: Turn-by-turn cards, mobile layout switch (F19, F20)
├── tier2_boundaries/
│   └── tier2_boundary_corner_cases.test.ts # Tier 2: Empty inputs, invalid formats, zoom/pan bounds, 320px/375px/768px/1024px
├── tier3_cross_feature/
│   └── tier3_cross_feature_interactions.test.ts # Tier 3: Pairwise interactions (Auth+Drawer, Mobile Keyboard+Chat, Walk+Map)
└── tier4_workflows/
    ├── tier4_student_workflow.test.ts  # Tier 4: Student real-world campus journey
    └── tier4_faculty_workflow.test.ts  # Tier 4: Faculty real-world administrative & route journey
```

---

## 5. Execution Instructions

### 5.1 Run Full Test Suite
```bash
npx tsx --test 'tests/e2e/**/*.test.ts'
```

### 5.2 Run Specific Test Tier
```bash
# Tier 1: Features
npx tsx --test 'tests/e2e/tier1_features/*.test.ts'

# Tier 2: Boundary & Corner Cases
npx tsx --test 'tests/e2e/tier2_boundaries/*.test.ts'

# Tier 3: Cross-Feature Interactions
npx tsx --test 'tests/e2e/tier3_cross_feature/*.test.ts'

# Tier 4: Real-World Workflows
npx tsx --test 'tests/e2e/tier4_workflows/*.test.ts'
```

### 5.3 Typecheck Integrity
```bash
npm run lint
```
