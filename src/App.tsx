import { useState, useEffect, useCallback } from 'react';
import { Header, ActiveTab } from './components/Header';
import { MobileNavDrawer } from './components/MobileNavDrawer';
import { LoginView } from './components/LoginView';
import { ChatView } from './components/ChatView';
import { WalkGuideView } from './components/WalkGuideView';
import { FeedbackCorpusView } from './components/FeedbackCorpusView';
import { SystemInitModal } from './components/SystemInitModal';
import { checkBackendHealth } from './services/sputnikApi';
import { getStoredSession, saveSession, clearSession } from './services/authService';
import { BackendStatus, AuthSession } from './types/sputnik';

/**
 * Root Application Component for Sputnik The Companion
 * Coordinates authentication gate, responsive app shell, mobile drawer,
 * and view tab routing across ABV-IIITM academic subsystems.
 */
export default function App() {
  // Synchronous lazy session initialization from localStorage
  const [session, setSession] = useState<AuthSession | null>(() => getStoredSession());

  // Application view navigation tab ('chat' | 'navigation' | 'feedback')
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');

  // Mobile slide-over navigation drawer state (<768px viewports)
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);

  // Landmark routing handoff state for WalkGuideView
  const [targetLandmarkId, setTargetLandmarkId] = useState<string | null>(null);

  // System Initialization & Diagnostics telemetry modal
  const [showInitModal, setShowInitModal] = useState<boolean>(false);
  const [isFirstBoot, setIsFirstBoot] = useState<boolean>(true);

  // FastAPI microservice backend status state
  const [backendStatus, setBackendStatus] = useState<BackendStatus | null>(null);

  // Poll backend health status
  const refreshBackendHealth = useCallback(async () => {
    try {
      const status = await checkBackendHealth();
      setBackendStatus(status);
    } catch {
      setBackendStatus({
        isConnected: false,
        url: '',
        error: 'Backend unreachable',
      });
    }
  }, []);

  useEffect(() => {
    refreshBackendHealth();
    // Re-check backend health periodically every 20 seconds
    const interval = setInterval(refreshBackendHealth, 20000);
    return () => clearInterval(interval);
  }, [refreshBackendHealth]);

  // Check URL parameters for deep-linking: e.g. ?view=feedback or ?init=1
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view') as ActiveTab | null;
    if (viewParam && (viewParam === 'chat' || viewParam === 'navigation' || viewParam === 'feedback')) {
      setActiveTab(viewParam);
    }
    if (params.get('init') === '1') {
      setShowInitModal(true);
      setIsFirstBoot(false);
    }
  }, []);

  // Multi-tab session synchronization: sync logout/login across browser tabs
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'sputnik_auth_session') {
        const currentSession = getStoredSession();
        setSession(currentSession);
        if (!currentSession) {
          setIsDrawerOpen(false);
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Auto-dismiss mobile drawer when window resizes to desktop breakpoint (>= 768px)
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768 && isDrawerOpen) {
        setIsDrawerOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isDrawerOpen]);

  // Session Authentication Lifecycle Handlers
  const handleLoginSuccess = useCallback((newSession: AuthSession) => {
    saveSession(newSession);
    setSession(newSession);
  }, []);

  const handleLogout = useCallback(() => {
    clearSession();
    setSession(null);
    setIsDrawerOpen(false);
  }, []);

  // View Tab & Navigation Handlers
  const handleTabChange = useCallback((tab: ActiveTab) => {
    setActiveTab(tab);
    setIsDrawerOpen(false); // Auto-dismiss mobile drawer on tab switch (TC3.3)
    if (tab === 'chat') {
      setTargetLandmarkId(null);
    }
  }, []);

  const handleOpenSystemInit = useCallback(() => {
    setIsFirstBoot(false);
    setShowInitModal(true);
    setIsDrawerOpen(false); // Close drawer so modal overlay is focused
  }, []);

  const handleNavigateToLandmark = useCallback((landmarkId: string) => {
    setTargetLandmarkId(landmarkId);
    setActiveTab('navigation');
  }, []);

  const handleNavigateWalk = useCallback((_originId: string, destId: string) => {
    setTargetLandmarkId(destId);
    setActiveTab('navigation');
  }, []);

  const handleOpenFeedback = useCallback((_prefilledQuery?: string) => {
    setActiveTab('feedback');
  }, []);

  // -------------------------------------------------------------
  // Root Authentication Gate:
  // Render LoginView when unauthenticated, strictly isolating app shell
  // -------------------------------------------------------------
  if (!session || !session.isAuthenticated) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  // -------------------------------------------------------------
  // Authenticated Application Shell:
  // Renders Header, MobileNavDrawer, Main View, and SystemInitModal
  // -------------------------------------------------------------
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#171717] flex flex-col font-sans">
      {/* 56px Top Utility Header with Desktop Tabs and Mobile Hamburger */}
      <Header
        activeTab={activeTab}
        onTabChange={handleTabChange}
        isBackendConnected={backendStatus?.isConnected ?? false}
        onOpenSystemInit={handleOpenSystemInit}
        userSession={session}
        onLogout={handleLogout}
        onOpenDrawer={() => setIsDrawerOpen(true)}
      />

      {/* Mobile Slide-over Navigation Drawer (< 768px viewports) */}
      <MobileNavDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onOpenSystemInit={handleOpenSystemInit}
        userSession={session}
        onLogout={handleLogout}
        isBackendConnected={backendStatus?.isConnected ?? false}
      />

      {/* Main Viewport Container */}
      <main className="flex-1 w-full">
        {activeTab === 'chat' && (
          <ChatView
            onNavigateToLandmark={handleNavigateToLandmark}
            onOpenFeedback={handleOpenFeedback}
            onNavigateWalk={handleNavigateWalk}
          />
        )}
        {activeTab === 'navigation' && (
          <WalkGuideView initialLandmarkId={targetLandmarkId} />
        )}
        {activeTab === 'feedback' && (
          <FeedbackCorpusView />
        )}
      </main>

      {/* System Initialization & Backend Telemetry Modal */}
      <SystemInitModal
        isOpen={showInitModal}
        onClose={() => setShowInitModal(false)}
        autoClose={isFirstBoot}
        backendStatus={backendStatus}
        onRefreshBackend={refreshBackendHealth}
      />
    </div>
  );
}
