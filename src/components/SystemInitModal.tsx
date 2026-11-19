import React, { useState, useEffect } from 'react';
import { Check, X, RefreshCw, Server } from 'lucide-react';
import { BackendStatus } from '../types/sputnik';
import { BrandMark } from './BrandMark';

interface SystemInitModalProps {
  isOpen: boolean;
  onClose: () => void;
  autoClose?: boolean;
  backendStatus?: BackendStatus | null;
  onRefreshBackend?: () => void;
}

export const SystemInitModal: React.FC<SystemInitModalProps> = ({
  isOpen,
  onClose,
  autoClose = false,
  backendStatus,
  onRefreshBackend,
}) => {
  const [progress, setProgress] = useState(78);
  const [isReady, setIsReady] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (autoClose) {
      // Simulate the real boot sequence from 78% to 100%.
      const timer1 = window.setTimeout(() => setProgress(92), 400);
      const timer2 = window.setTimeout(() => {
        setProgress(100);
        setIsReady(true);
      }, 900);
      const timer3 = window.setTimeout(onClose, 1400);

      return () => {
        window.clearTimeout(timer1);
        window.clearTimeout(timer2);
        window.clearTimeout(timer3);
      };
    }

    setProgress(100);
    setIsReady(true);
    return undefined;
  }, [isOpen, autoClose, onClose]);

  const handleRefresh = () => {
    if (!onRefreshBackend) return;
    setIsRefreshing(true);
    onRefreshBackend();
    window.setTimeout(() => setIsRefreshing(false), 700);
  };

  if (!isOpen) return null;

  const details = backendStatus?.details;
  const lastChecked = backendStatus?.lastChecked
    ? backendStatus.lastChecked.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null;

  return (
    <div className="fixed inset-0 z-50 flex min-h-screen items-center justify-center overflow-y-auto overscroll-contain bg-[#171717]/40 p-3 py-4 backdrop-blur-xs sm:p-4 sm:py-8">
      <div className="relative my-auto max-h-[calc(100vh-2rem)] w-full max-w-[460px] overflow-y-auto rounded-[12px] border border-[#ebebeb] bg-white p-5 shadow-xl transition-all animate-in fade-in zoom-in-95 duration-200 sm:p-6 md:p-8">
        {!autoClose && (
          <button
            onClick={onClose}
            className="absolute right-4 top-4 rounded-md p-1 text-[#888888] transition-colors hover:text-[#171717]"
            aria-label="Close telemetry modal"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* Emblem */}
        <div className="mb-4 flex justify-center">
          <div className="flex h-13 w-13 items-center justify-center rounded-[10px] border border-[#ebebeb] bg-[#fafafa] text-[#171717] shadow-2xs">
            <BrandMark size={26} />
          </div>
        </div>

        {/* Identity */}
        <div className="mb-1 text-center">
          <div className="inline-flex items-center justify-center gap-2">
            <h2 className="text-[19px] font-semibold leading-tight tracking-[-0.03em] text-[#171717]">
              Sputnik
            </h2>
            <span className="rounded-[4px] border border-[#ebebeb] bg-[#F5F5F5] px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-tight text-[#4D4D4D]">
              ABV-IIITM GWALIOR
            </span>
          </div>
        </div>

        <p className="mb-4 text-center text-[12px] tracking-[-0.01em] text-[#888888]">
          Classical ML intent router &amp; campus navigation engine
        </p>

        {/* Progress */}
        <div className="mb-4">
          <div className="h-1 w-full overflow-hidden rounded-full bg-[#ebebeb]">
            <div
              className="h-full rounded-full bg-[#171717] transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Boot checklist */}
        <div className="mb-4 space-y-2 rounded-[8px] border border-[#ebebeb] bg-[#fafafa] p-3 font-mono text-[11.5px]">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] bg-[#d1fae5] text-[#047857]">
              <Check className="h-2.5 w-2.5 stroke-[3]" />
            </span>
            <span className="truncate tracking-tight text-[#171717]">
              Indexed {details?.corpus_passages?.toLocaleString() ?? '1,780'} verified campus passages
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] bg-[#d1fae5] text-[#047857]">
              <Check className="h-2.5 w-2.5 stroke-[3]" />
            </span>
            <span className="truncate tracking-tight text-[#171717]">
              5-class intent router ready
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isReady ? (
              <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] bg-[#d1fae5] text-[#047857]">
                <Check className="h-2.5 w-2.5 stroke-[3]" />
              </span>
            ) : (
              <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#171717]" />
              </span>
            )}
            <span className="truncate tracking-tight text-[#171717]">
              {isReady ? 'Campus graph mounted' : 'Mounting campus graph...'}
            </span>
          </div>
        </div>

        {/* Service status — intentionally no endpoint or credential disclosure */}
        {!autoClose && (
          <div className="mb-4 rounded-[8px] border border-[#EBEBEB] bg-[#FAFAFA] p-3 text-left">
            <div className="mb-2 flex items-center justify-between border-b border-[#EBEBEB] pb-2">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#171717]">
                <Server className="h-3.5 w-3.5 text-[#171717]" />
                <span>Retrieval service</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    backendStatus?.isConnected ? 'animate-pulse bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                <span className="font-mono text-[10.5px] font-medium text-[#4D4D4D]">
                  {backendStatus?.isConnected ? 'ONLINE' : 'LOCAL MIRROR'}
                </span>
                {onRefreshBackend && (
                  <button
                    onClick={handleRefresh}
                    title="Refresh health check"
                    aria-label="Refresh service health check"
                    className="rounded p-1 text-[#888888] transition-colors hover:text-[#171717]"
                  >
                    <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-2 font-mono text-[11px]">
              <div>
                <span className="block text-[9.5px] uppercase tracking-[0.3px] text-[#888888]">Latency</span>
                <span className={backendStatus?.isConnected ? 'font-medium text-emerald-600' : 'text-[#171717]'}>
                  {backendStatus?.latencyMs != null ? `${backendStatus.latencyMs} ms` : '—'}
                </span>
              </div>
              <div>
                <span className="block text-[9.5px] uppercase tracking-[0.3px] text-[#888888]">Corpus</span>
                <span className="text-[#171717]">
                  {details?.corpus_passages?.toLocaleString() ?? '1,780'} passages
                </span>
              </div>
              <div className="col-span-2">
                <span className="block text-[9.5px] uppercase tracking-[0.3px] text-[#888888]">Classifier</span>
                <span className="block text-[#171717] leading-[16px]" title={details?.model_type}>
                  {details?.model_type ?? 'Client-side deterministic mirror'}
                </span>
              </div>
              {lastChecked && (
                <div className="col-span-2 flex items-center justify-between border-t border-[#EBEBEB] pt-1.5 text-[10px] text-[#888888]">
                  <span>Last health check</span>
                  <span>{lastChecked}</span>
                </div>
              )}
            </div>

            {!backendStatus?.isConnected && (
              <p className="mt-2.5 border-t border-[#EBEBEB] pt-2 text-[10.5px] leading-[16px] text-[#888888]">
                Running the client-side deterministic mirror. Queries stay in this browser while the remote
                service is unreachable.
              </p>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#ebebeb] pt-1 font-mono text-[10.5px] uppercase tracking-wider text-[#888888]">
          <span className="tracking-[0.05em]">Zero-GPU · Deterministic engine</span>
          <span className="font-medium text-[#171717]">{progress}%</span>
        </div>

        {!autoClose && (
          <button
            onClick={onClose}
            className="mt-4 w-full rounded-md bg-[#171717] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2E2E2E]"
          >
            Continue to application →
          </button>
        )}
      </div>
    </div>
  );
};

export default SystemInitModal;
