import React, { useState } from 'react';
import {
  GraduationCap,
  Building2,
  ArrowRight,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  Zap,
  CheckCircle2,
} from 'lucide-react';
import { AuthSession } from '../types/sputnik';
import { mockAuthenticate, STUDENT_PRESET, FACULTY_PRESET } from '../services/authService';

export interface LoginViewProps {
  onLoginSuccess: (session: AuthSession) => void;
  initialRole?: 'student' | 'faculty';
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLoginSuccess,
  initialRole = 'student',
}) => {
  const [role, setRole] = useState<'student' | 'faculty'>(initialRole);
  const [identifier, setIdentifier] = useState('');
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Quick fill handler
  const handleQuickFill = (presetRole: 'student' | 'faculty') => {
    setRole(presetRole);
    setError(null);
    if (presetRole === 'student') {
      setIdentifier(STUDENT_PRESET.identifier);
      setPasscode('iiitm2024');
    } else {
      setIdentifier(FACULTY_PRESET.identifier);
      setPasscode('iiitm2024');
    }
  };

  // Switch role tab
  const handleRoleChange = (newRole: 'student' | 'faculty') => {
    if (newRole !== role) {
      setRole(newRole);
      setError(null);
      // If previous value was preset, switch to new preset value
      if (identifier === STUDENT_PRESET.identifier && newRole === 'faculty') {
        setIdentifier(FACULTY_PRESET.identifier);
      } else if (identifier === FACULTY_PRESET.identifier && newRole === 'student') {
        setIdentifier(STUDENT_PRESET.identifier);
      }
    }
  };

  // Form submit handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedId = identifier.trim();
    if (!trimmedId) {
      setError(
        role === 'student'
          ? 'Please enter your Roll Number or Institute Email.'
          : 'Please enter your Faculty Code or Institute Email.'
      );
      return;
    }

    if (!passcode) {
      setError('Please enter your security passcode or CAS PIN.');
      return;
    }

    setIsAuthenticating(true);

    try {
      const session = await mockAuthenticate(trimmedId, passcode, role);
      onLoginSuccess(session);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Authentication failed. Please verify your credentials.';
      setError(message);
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#FAFAFA] flex flex-col justify-between items-center px-4 py-8 sm:py-12 select-none">
      {/* Top Anchor: Institute Emblem & Portal Title */}
      <header className="flex flex-col items-center text-center max-w-md w-full mb-6 sm:mb-8">
        <div
          className="w-12 h-12 rounded-[10px] bg-white border border-[#EBEBEB] flex items-center justify-center shadow-xs mb-3.5"
          aria-hidden="true"
        >
          {/* Sputnik geometric satellite emblem */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            width="28"
            height="28"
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

        <div className="flex items-center gap-2 mb-1.5 flex-wrap justify-center">
          <h1 className="text-[20px] font-semibold text-[#171717] tracking-[-0.4px]">
            Sputnik
          </h1>
          <span className="text-[11px] font-mono tracking-[0.2px] uppercase px-2 py-0.5 rounded bg-[#F5F5F5] text-[#4D4D4D] border border-[#EBEBEB] font-medium">
            ABV-IIITM GWALIOR
          </span>
        </div>

        <p className="text-[13px] text-[#4D4D4D] font-normal leading-relaxed">
          Central Authentication Service (CAS) &amp; Deterministic ML Companion
        </p>
      </header>

      {/* Main Login Utility Card */}
      <main className="w-full max-w-[460px] bg-white border border-[#EBEBEB] rounded-[10px] shadow-xs p-5 sm:p-8">
        {/* Persona Switcher Tabs */}
        <div
          className="bg-[#F5F5F5] p-1 rounded-[8px] border border-[#EBEBEB] grid grid-cols-2 gap-1 mb-5"
          role="tablist"
          aria-label="User Persona Selector"
        >
          <button
            type="button"
            role="tab"
            aria-selected={role === 'student'}
            onClick={() => handleRoleChange('student')}
            disabled={isAuthenticating}
            className={`py-2 px-3 text-[13px] font-medium rounded-[6px] transition-all flex items-center justify-center gap-2 cursor-pointer ${
              role === 'student'
                ? 'bg-[#171717] text-white shadow-xs'
                : 'text-[#4D4D4D] hover:text-[#171717] hover:bg-black/5'
            } ${isAuthenticating ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <GraduationCap className="w-4 h-4 shrink-0" />
            <span>Student Portal</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={role === 'faculty'}
            onClick={() => handleRoleChange('faculty')}
            disabled={isAuthenticating}
            className={`py-2 px-3 text-[13px] font-medium rounded-[6px] transition-all flex items-center justify-center gap-2 cursor-pointer ${
              role === 'faculty'
                ? 'bg-[#171717] text-white shadow-xs'
                : 'text-[#4D4D4D] hover:text-[#171717] hover:bg-black/5'
            } ${isAuthenticating ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span>Faculty &amp; Staff</span>
          </button>
        </div>

        {/* Persona Guidance Context Pill */}
        <div className="bg-[#FAFAFA] border border-[#EBEBEB] rounded-[6px] px-3 py-2 mb-5 text-[12px] text-[#4D4D4D] flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#171717] shrink-0" />
          <span>
            {role === 'student' ? (
              <>Use Roll No (<span className="font-mono text-[#171717]">2023BCS-042</span>) or institute LDAP email.</>
            ) : (
              <>Use Faculty Code (<span className="font-mono text-[#171717]">FAC-CS-108</span>) or official staff email.</>
            )}
          </span>
        </div>

        {/* Inline Error Alert */}
        {error && (
          <div
            className="mb-5 p-3 rounded-[6px] bg-[#FFF5F5] border border-[#F7D4D6] text-[#EE0000] text-[13px] flex items-start gap-2.5"
            role="alert"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="leading-snug">{error}</div>
          </div>
        )}

        {/* Authentication Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Identifier Input */}
          <div>
            <label
              htmlFor="identifier-input"
              className="block text-[13px] font-medium text-[#171717] mb-1.5"
            >
              {role === 'student' ? 'Roll Number or Institute Email' : 'Faculty Code or Institute Email'}
            </label>
            <input
              id="identifier-input"
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              disabled={isAuthenticating}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={
                role === 'student'
                  ? 'e.g. 2023BCS-042 or aditya.bcs23@iiitm.ac.in'
                  : 'e.g. FAC-CS-108 or kvsharma@iiitm.ac.in'
              }
              className="w-full text-[16px] sm:text-[14px] leading-5 h-11 sm:h-10 px-3.5 bg-white border border-[#EBEBEB] rounded-[6px] text-[#171717] placeholder:text-[#888888] focus:outline-none focus:border-[#171717] focus:ring-1 focus:ring-[#171717] font-mono sm:font-sans transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          {/* Passcode Input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="passcode-input"
                className="text-[13px] font-medium text-[#171717]"
              >
                Security Passcode / CAS PIN
              </label>
              <span className="text-[11px] font-mono text-[#888888]">
                Demo PIN: iiitm2024
              </span>
            </div>
            <div className="relative">
              <input
                id="passcode-input"
                type={showPasscode ? 'text' : 'password'}
                disabled={isAuthenticating}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter password or demo PIN"
                className="w-full text-[16px] sm:text-[14px] leading-5 h-11 sm:h-10 pl-3.5 pr-10 bg-white border border-[#EBEBEB] rounded-[6px] text-[#171717] placeholder:text-[#888888] focus:outline-none focus:border-[#171717] focus:ring-1 focus:ring-[#171717] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <button
                type="button"
                onClick={() => setShowPasscode(!showPasscode)}
                tabIndex={-1}
                aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#888888] hover:text-[#171717] transition-colors cursor-pointer"
              >
                {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Action Button */}
          <button
            type="submit"
            disabled={isAuthenticating}
            className="w-full h-11 sm:h-10 mt-2 bg-[#171717] hover:bg-[#333333] text-white text-[14px] font-medium rounded-[6px] transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isAuthenticating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Verifying with CAS...</span>
              </>
            ) : (
              <>
                <span>Sign in to Sputnik Gateway</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </>
            )}
          </button>
        </form>

        {/* Demo Preset Divider */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#EBEBEB]" />
          </div>
          <div className="relative flex justify-center text-[10.5px] font-mono uppercase tracking-[0.4px]">
            <span className="bg-white px-2.5 text-[#888888]">
              Instant Demo Presets
            </span>
          </div>
        </div>

        {/* Quick Fill Demo Chips */}
        <div className="space-y-2">
          {/* Student Preset Chip */}
          <button
            type="button"
            onClick={() => handleQuickFill('student')}
            disabled={isAuthenticating}
            className={`w-full text-left p-2.5 sm:p-3 rounded-[8px] border transition-all flex items-center justify-between cursor-pointer group ${
              role === 'student' && identifier === STUDENT_PRESET.identifier
                ? 'bg-[#F5F5F5] border-[#171717]'
                : 'bg-[#FAFAFA] hover:bg-[#F5F5F5] border-[#EBEBEB] hover:border-[#A1A1A1]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-[6px] bg-white border border-[#EBEBEB] flex items-center justify-center text-[#171717] shrink-0">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[13px] font-medium text-[#171717] flex items-center gap-1.5">
                  <span>Aditya Sharma</span>
                  <span className="text-[11px] font-mono text-[#4D4D4D] bg-white px-1.5 py-0.5 rounded border border-[#EBEBEB]">
                    2023BCS-042
                  </span>
                </div>
                <div className="text-[11.5px] text-[#888888]">
                  B.Tech CSE (2nd Yr) · Aravali BH-1
                </div>
              </div>
            </div>
            <div className="flex items-center text-[11px] font-mono text-[#4D4D4D] gap-1 group-hover:text-[#171717]">
              <Zap className="w-3.5 h-3.5 fill-[#171717] text-[#171717]" />
              <span className="hidden sm:inline">Fill</span>
            </div>
          </button>

          {/* Faculty Preset Chip */}
          <button
            type="button"
            onClick={() => handleQuickFill('faculty')}
            disabled={isAuthenticating}
            className={`w-full text-left p-2.5 sm:p-3 rounded-[8px] border transition-all flex items-center justify-between cursor-pointer group ${
              role === 'faculty' && identifier === FACULTY_PRESET.identifier
                ? 'bg-[#F5F5F5] border-[#171717]'
                : 'bg-[#FAFAFA] hover:bg-[#F5F5F5] border-[#EBEBEB] hover:border-[#A1A1A1]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-[6px] bg-white border border-[#EBEBEB] flex items-center justify-center text-[#171717] shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[13px] font-medium text-[#171717] flex items-center gap-1.5">
                  <span>Dr. K. V. Sharma</span>
                  <span className="text-[11px] font-mono text-[#4D4D4D] bg-white px-1.5 py-0.5 rounded border border-[#EBEBEB]">
                    FAC-CS-108
                  </span>
                </div>
                <div className="text-[11.5px] text-[#888888]">
                  Assoc. Professor · Academic Senate
                </div>
              </div>
            </div>
            <div className="flex items-center text-[11px] font-mono text-[#4D4D4D] gap-1 group-hover:text-[#171717]">
              <Zap className="w-3.5 h-3.5 fill-[#171717] text-[#171717]" />
              <span className="hidden sm:inline">Fill</span>
            </div>
          </button>
        </div>

        {/* Telemetry Security Footer */}
        <div className="border-t border-[#EBEBEB] pt-4 mt-6 text-center">
          <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono text-[#888888] mb-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>ABV-IIITM Central Authentication Service (CAS v2.4)</span>
          </div>
          <div className="text-[10.5px] font-mono text-[#888888] leading-tight">
            Deterministic Ed25519 Token Gate · Local ML Sandbox · Zero Cloud GPU Leakage
          </div>
        </div>
      </main>

      {/* Global Academic Footnote */}
      <footer className="mt-6 sm:mt-8 text-center text-[11.5px] text-[#888888] font-mono">
        Atal Bihari Vajpayee Indian Institute of Information Technology &amp; Management, Gwalior
      </footer>
    </div>
  );
};
export default LoginView;
