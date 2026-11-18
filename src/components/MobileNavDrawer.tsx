import React, { useEffect, useRef } from 'react';
import {
  X,
  MessageSquare,
  Navigation,
  Database,
  Activity,
  LogOut,
  Building,
  GraduationCap,
  MapPin,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { ActiveTab } from './Header';
import { AuthSession } from '../types/sputnik';

export interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onOpenSystemInit?: () => void;
  userSession?: AuthSession | null;
  onLogout?: () => void;
  isBackendConnected?: boolean;
}

interface NavItemConfig {
  id: ActiveTab;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  dotColor: string;
  badgeDomain: string;
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'chat',
    title: 'Ask Sputnik',
    subtitle: 'Deterministic Classical ML Intent Routing',
    icon: MessageSquare,
    dotColor: '#0369A1', // Academics & Curriculum token
    badgeDomain: 'Academics & ML',
  },
  {
    id: 'navigation',
    title: 'Campus Walk Guide',
    subtitle: '14-Landmark Planar Topological Walk',
    icon: Navigation,
    dotColor: '#047857', // Facilities & Hostels token
    badgeDomain: 'Topological GIS',
  },
  {
    id: 'feedback',
    title: 'Feedback & Corpus',
    subtitle: 'Passage Corrections & Intent Triage',
    icon: Database,
    dotColor: '#B45309', // Admissions & Careers token
    badgeDomain: 'Community Triage',
  },
];

export const MobileNavDrawer: React.FC<MobileNavDrawerProps> = ({
  isOpen,
  onClose,
  activeTab,
  onTabChange,
  onOpenSystemInit,
  userSession,
  onLogout,
  isBackendConnected = false,
}) => {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  // Body scroll locking, ESC key dismissal, and desktop resize handler
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus close button on drawer open
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    const handleResize = () => {
      if (window.innerWidth >= 768) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTabClick = (tab: ActiveTab) => {
    onTabChange(tab);
    onClose();
  };

  const handleSystemInitClick = () => {
    if (onOpenSystemInit) {
      onOpenSystemInit();
    }
    onClose();
  };

  const handleLogoutClick = () => {
    if (onLogout) {
      onLogout();
    }
    onClose();
  };

  const user = userSession?.user;
  const isStudent = user?.role === 'student';

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* 1. Backdrop Blur Overlay */}
      <div
        className="fixed inset-0 bg-[#171717]/40 backdrop-blur-xs transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* 2. Slide-Over Drawer Container */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Navigation Menu"
        className="relative z-10 w-[85vw] max-w-[320px] h-full bg-white border-l border-[#EBEBEB] shadow-2xl flex flex-col justify-between select-none animate-in slide-in-from-right duration-200 ease-out"
      >
        {/* Top Header Bar */}
        <div className="h-[56px] px-4 border-b border-[#EBEBEB] flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-2">
            {/* Sputnik Satellite SVG Emblem */}
            <div className="w-[20px] h-[20px] flex items-center justify-center text-[#171717]" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
                <circle cx="12" cy="12" r="9.5" stroke="#171717" strokeWidth="2" strokeDasharray="8 6.92" strokeLinecap="round" />
                <line x1="17.1" y1="6.9" x2="15.4" y2="8.6" stroke="#171717" strokeWidth="1.75" strokeLinecap="round" />
                <line x1="17.1" y1="17.1" x2="15.4" y2="15.4" stroke="#171717" strokeWidth="1.75" strokeLinecap="round" />
                <line x1="6.9" y1="17.1" x2="8.6" y2="15.4" stroke="#171717" strokeWidth="1.75" strokeLinecap="round" />
                <line x1="6.9" y1="6.9" x2="8.6" y2="8.6" stroke="#171717" strokeWidth="1.75" strokeLinecap="round" />
                <circle cx="12" cy="12" r="3.75" stroke="#171717" strokeWidth="1.5" fill="#FFFFFF" />
                <circle cx="12" cy="12" r="1.5" fill="#171717" />
              </svg>
            </div>
            <span className="font-semibold text-[16px] tracking-[-0.3px] text-[#171717]">
              Sputnik
            </span>
            <span className="text-[10px] font-mono tracking-wider uppercase px-1.5 py-0.5 rounded bg-[#F5F5F5] text-[#4D4D4D] border border-[#EBEBEB]">
              IIITM
            </span>
          </div>

          {/* Accessible Close Button */}
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="p-2 text-[#4D4D4D] hover:text-[#171717] hover:bg-[#F5F5F5] rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Center Content */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-4 overscroll-contain">
          {/* Section A: Active Persona Profile Card */}
          {user && (
            <section
              aria-label="User Profile"
              className="bg-[#FAFAFA] border border-[#EBEBEB] rounded-lg p-3 space-y-2.5"
            >
              {/* Profile Header: Name & Role Badge */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {isStudent ? (
                      <GraduationCap className="w-3.5 h-3.5 text-[#0369A1] shrink-0" />
                    ) : (
                      <Building className="w-3.5 h-3.5 text-[#4338CA] shrink-0" />
                    )}
                    <h2 className="text-[13px] font-semibold text-[#171717] truncate leading-tight">
                      {user.name} ({user.role.toUpperCase()})
                    </h2>
                  </div>
                  <p className="text-[11px] text-[#4D4D4D] truncate mt-0.5 font-medium">
                    {user.programOrDesignation}
                  </p>
                </div>
                <span
                  className={`text-[9.5px] font-mono uppercase px-1.5 py-0.5 rounded font-semibold shrink-0 border ${
                    isStudent
                      ? 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]'
                      : 'bg-[#E0E7FF] text-[#4338CA] border-[#C7D2FE]'
                  }`}
                >
                  {user.role}
                </span>
              </div>

              {/* Profile Telemetry Fields */}
              <div className="space-y-1 text-[11px] font-mono text-[#4D4D4D] border-t border-[#EBEBEB] pt-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[#888888] shrink-0">ID:</span>
                  <span className="font-semibold text-[#171717] bg-white px-1.5 py-0.5 rounded border border-[#EBEBEB]">
                    {user.identifier}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 truncate" title={user.department}>
                  <span className="text-[#888888] shrink-0">Dept:</span>
                  <span className="truncate">{user.department}</span>
                </div>
                <div className="flex items-center gap-1.5 truncate" title={user.hostelOrOffice}>
                  <MapPin className="w-3 h-3 text-[#888888] shrink-0" />
                  <span className="truncate">{user.hostelOrOffice}</span>
                </div>
                <div className="flex items-center gap-1.5 truncate" title={user.email}>
                  <Mail className="w-3 h-3 text-[#888888] shrink-0" />
                  <span className="truncate">{user.email}</span>
                </div>
              </div>

              {/* Prominent Sign Out Button */}
              {onLogout && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleLogoutClick}
                    className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-rose-700 bg-rose-50/80 hover:bg-rose-100 border border-rose-200/80 rounded-md transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0" />
                    <span>Sign Out / Switch Persona</span>
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Section B: Primary Navigation Group */}
          <nav aria-label="Mobile Navigation" className="space-y-1.5">
            <div className="px-1 text-[10.5px] font-mono uppercase tracking-wider text-[#888888] font-medium">
              Navigation Views
            </div>

            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabClick(item.id)}
                  className={`w-full text-left p-2.5 rounded-md border transition-all flex items-start gap-3 cursor-pointer ${
                    isActive
                      ? 'bg-[#171717] text-white border-[#171717] shadow-xs'
                      : 'bg-white hover:bg-[#F5F5F5] text-[#171717] border-[#EBEBEB]'
                  }`}
                >
                  {/* Category Dot Indicator */}
                  <div className="pt-0.5 shrink-0">
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-full border border-black/10"
                      style={{ backgroundColor: item.dotColor }}
                      aria-hidden="true"
                    />
                  </div>

                  {/* Title & Subtitle */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[13px] font-semibold leading-tight">
                        {item.title}
                      </span>
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-white/80' : 'text-[#888888]'
                        }`}
                      />
                    </div>
                    <p
                      className={`text-[10.5px] leading-snug mt-0.5 truncate ${
                        isActive ? 'text-white/70' : 'text-[#888888]'
                      }`}
                    >
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Section C: Diagnostic Launcher & System Telemetry */}
          <section aria-label="System Diagnostics" className="space-y-1.5 pt-1">
            <div className="px-1 text-[10.5px] font-mono uppercase tracking-wider text-[#888888] font-medium">
              Diagnostics & Telemetry
            </div>

            <button
              type="button"
              onClick={handleSystemInitClick}
              className="w-full text-left p-2.5 rounded-md border border-[#EBEBEB] bg-[#FAFAFA] hover:bg-[#F5F5F5] transition-colors flex items-center justify-between gap-2.5 cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Activity className="w-4 h-4 text-[#171717] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[12px] font-medium text-[#171717]">
                    System Initialization
                  </div>
                  <div className="text-[10px] font-mono text-[#888888] truncate">
                    {isBackendConnected ? 'FastAPI Microservice · Online' : 'Corpus Metrics · Model Config'}
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-mono text-[#4D4D4D] px-1.5 py-0.5 bg-white border border-[#EBEBEB] rounded shrink-0">
                Inspect ↗
              </span>
            </button>
          </section>
        </div>

        {/* Bottom Drawer Footer: Monospace Security Notice & Safe Area */}
        <div className="p-3 border-t border-[#EBEBEB] bg-[#FAFAFA] shrink-0 text-[10px] font-mono text-[#888888] space-y-1 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
              <span>CAS Verified Session</span>
            </span>
            <span>ABV-IIITM Gwalior</span>
          </div>
          {userSession?.token && (
            <div className="text-[9px] text-[#A1A1A1] truncate">
              Token: {userSession.token}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
