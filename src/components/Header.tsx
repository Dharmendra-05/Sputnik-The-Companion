import React from 'react';
import { Menu } from 'lucide-react';
import { AuthSession } from '../types/sputnik';

export type ActiveTab = 'chat' | 'navigation' | 'feedback';

export interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  isBackendConnected?: boolean;
  onOpenSystemInit?: () => void;
  userSession?: AuthSession | null;
  onLogout?: () => void;
  onOpenMenu?: () => void;
  onOpenDrawer?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  isBackendConnected = false,
  onOpenSystemInit,
  userSession,
  onLogout,
  onOpenMenu,
  onOpenDrawer,
}) => {
  const handleMenuToggle = () => {
    if (onOpenMenu) {
      onOpenMenu();
    } else if (onOpenDrawer) {
      onOpenDrawer();
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full min-h-[56px] bg-white border-b border-[#EBEBEB] safe-top px-4 md:px-6 flex items-center justify-between">
      {/* Left: Brand lockup */}
      <div
        className="flex items-center gap-2 sm:gap-2.5 shrink-0 cursor-pointer select-none"
        onClick={onOpenSystemInit}
        title="Click to view System Initialization Telemetry"
      >
        <div className="w-[22px] h-[22px] flex items-center justify-center text-[#171717] shrink-0" aria-hidden="true">
          {/* Sputnik geometric satellite icon from master design specification */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            className="shrink-0"
          >
            <circle
              cx="12"
              cy="12"
              r="9.5"
              stroke="#171717"
              strokeWidth="2"
              strokeDasharray="8 6.92"
              strokeLinecap="round"
            />
            <line x1="17.1" y1="6.9" x2="15.4" y2="8.6" stroke="#171717" strokeWidth="1.75" strokeLinecap="round" />
            <line x1="17.1" y1="17.1" x2="15.4" y2="15.4" stroke="#171717" strokeWidth="1.75" strokeLinecap="round" />
            <line x1="6.9" y1="17.1" x2="8.6" y2="15.4" stroke="#171717" strokeWidth="1.75" strokeLinecap="round" />
            <line x1="6.9" y1="6.9" x2="8.6" y2="8.6" stroke="#171717" strokeWidth="1.75" strokeLinecap="round" />
            <circle cx="12" cy="12" r="3.75" stroke="#171717" strokeWidth="1.5" fill="#FFFFFF" />
            <circle cx="12" cy="12" r="1.5" fill="#171717" />
          </svg>
        </div>

        <span className="font-semibold text-[16px] sm:text-[17px] tracking-[-0.4px] text-[#171717] shrink-0">
          Sputnik
        </span>

        <span className="text-[10px] sm:text-[11px] font-mono tracking-[0.2px] uppercase px-1.5 sm:px-2 py-0.5 rounded bg-[#F5F5F5] text-[#4D4D4D] border border-[#EBEBEB] font-medium shrink-0">
          <span className="hidden sm:inline">ABV-IIITM GWALIOR</span>
          <span className="sm:hidden">IIITM</span>
        </span>
      </div>

      {/* Center/Right: Navigation controls, engine status, persona chip, and mobile menu trigger */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Desktop Navigation Segmented Tab Control: Hidden on mobile (< md), visible on tablet/desktop (>= md) */}
        <nav
          className="hidden md:inline-flex items-center bg-[#F5F5F5] p-[3px] rounded-[6px] border border-[#EBEBEB] gap-[2px]"
          aria-label="Application View"
        >
          <button
            onClick={() => onTabChange('chat')}
            className={`px-3 py-1 text-[13px] font-medium rounded transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'chat'
                ? 'bg-[#171717] text-white shadow-xs'
                : 'text-[#4D4D4D] hover:text-[#171717]'
            }`}
          >
            Ask Sputnik
          </button>
          <button
            onClick={() => onTabChange('navigation')}
            className={`px-3 py-1 text-[13px] font-medium rounded transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'navigation'
                ? 'bg-[#171717] text-white shadow-xs'
                : 'text-[#4D4D4D] hover:text-[#171717]'
            }`}
          >
            Campus Walk Guide
          </button>
          <button
            onClick={() => onTabChange('feedback')}
            className={`px-3 py-1 text-[13px] font-medium rounded transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'feedback'
                ? 'bg-[#171717] text-white shadow-xs'
                : 'text-[#4D4D4D] hover:text-[#171717]'
            }`}
          >
            Feedback &amp; Corpus
          </button>
        </nav>

        {/* Engine status indicator */}
        <div
          onClick={onOpenSystemInit}
          className="flex items-center gap-1.5 text-[11px] font-mono text-[#888888] px-2 py-0.5 bg-[#FAFAFA] hover:bg-[#F5F5F5] rounded border border-[#EBEBEB] cursor-pointer transition-colors shrink-0"
          title={
            isBackendConnected
              ? 'FastAPI Microservice Online · Click to view backend telemetry & endpoints'
              : 'Deterministic Local ML Engine · Click to connect to FastAPI microservice'
          }
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isBackendConnected ? 'bg-emerald-500 animate-pulse shadow-xs shadow-emerald-500/50' : 'bg-[#171717]'
            }`}
          />
          <span className="hidden sm:inline">
            {isBackendConnected ? 'FastAPI Connected' : 'Local ML · 0 GPU'}
          </span>
          <span className="sm:hidden">
            {isBackendConnected ? 'Online' : 'Local'}
          </span>
        </div>

        {/* Desktop User Persona Chip with Logout: Visible exclusively on desktop (>= md) */}
        {userSession?.user && (
          <div className="hidden md:flex items-center gap-2 pl-2 border-l border-[#EBEBEB]">
            <div className="flex items-center gap-1.5 text-[12px] bg-[#FAFAFA] border border-[#EBEBEB] px-2.5 py-1 rounded-[6px]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#171717]" />
              <span className="font-medium text-[#171717] truncate max-w-[110px] lg:max-w-none">
                {userSession.user.name}
              </span>
              <span className="text-[#888888] font-mono text-[11px]">·</span>
              <span className="font-mono text-[11px] text-[#4D4D4D]">
                {userSession.user.identifier}
              </span>
              <span
                className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border font-semibold ${
                  userSession.user.role === 'student'
                    ? 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]'
                    : 'bg-[#E0E7FF] text-[#4338CA] border-[#C7D2FE]'
                }`}
              >
                {userSession.user.role}
              </span>
            </div>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="px-2.5 py-1 text-[12px] font-medium text-[#4D4D4D] hover:text-[#171717] hover:bg-[#F5F5F5] rounded border border-[#EBEBEB] transition-colors cursor-pointer"
                title="Sign out of Sputnik session"
                aria-label="Logout"
              >
                Logout
              </button>
            )}
          </div>
        )}

        {/* Mobile Hamburger Button Trigger: Visible exclusively on mobile (< md) */}
        <button
          type="button"
          onClick={handleMenuToggle}
          className="md:hidden p-1.5 text-[#171717] hover:bg-[#F5F5F5] rounded-[6px] border border-[#EBEBEB] transition-colors cursor-pointer flex items-center justify-center shrink-0"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5 text-[#171717]" />
        </button>
      </div>
    </header>
  );
};
