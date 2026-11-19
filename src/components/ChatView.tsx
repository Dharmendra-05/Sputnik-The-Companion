import React, { useState, useEffect, useRef } from 'react';
import {
  ExternalLink,
  MapPin,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  MessageSquarePlus,
  Loader2,
  ArrowUpRight,
  BookOpen,
  Route,
  Sparkles,
} from 'lucide-react';
import { ChatResponse, MLIntentCategoryName } from '../types/sputnik';
import { sendChatQuery } from '../services/sputnikApi';
import { CATEGORY_THEMES } from '../data/groundedCorpusMirror';
import { BrandMark } from './BrandMark';
import { MarkdownAnswer } from './MarkdownAnswer';

interface ChatViewProps {
  onNavigateToLandmark?: (landmarkId: string) => void;
  onOpenFeedback?: (prefilledQuery?: string) => void;
  onNavigateWalk?: (originId: string, destId: string) => void;
}

const STARTER_PROMPTS = [
  'Where is the Central Library?',
  'What are the B.Tech admission criteria?',
  'What are the rules and facilities for girls hostel?',
  'Hostel mess rules and timings',
  'Walk from Main Gate to Sports Complex',
];

const WALK_PROMPT = 'walk from main gate to sports complex';

/** Removes the leading domain telemetry line already surfaced in the answer header. */
function stripDomainLine(answer: string): string {
  return answer.replace(/^\s*\*\*Domain:\*\*[^\n]*(?:\n+|$)/, '').trim();
}

/**
 * The backend appends a redundant "Verbalized Data Summary" after extracted
 * tables. Keep the structured answer primary and tuck the raw row narration
 * behind a disclosure.
 */
function splitVerbalizedSummary(answer: string): { main: string; summary: string | null } {
  const marker = answer.match(/(?:^|\n)\s*(?:\*\*)?Verbalized Data Summary:?(?:\*\*)?\s*(?:\n|$)/i);
  if (!marker || marker.index === undefined) {
    return { main: answer, summary: null };
  }
  return {
    main: answer.slice(0, marker.index).trim(),
    summary: answer.slice(marker.index + marker[0].length).trim() || null,
  };
}

/** Strips markdown noise so retrieved-excerpt previews read as plain text. */
function cleanExcerptText(text: string): string {
  // Table chunks repeat the full GFM table; the answer already renders it.
  const preview = text
    .replace(/^\[Document:[^\]]*\]\s*/i, '')
    .split(/Structured Table:/i)[0]
    .split(/Verbalized Data Summary:/i)[0];

  const dimensions = preview.match(/Dimensions:\s*([^\n|]+)/i)?.[1]?.trim();

  const prose = preview
    .replace(/^#+\s*/gm, '')
    .replace(/\bSource:\s*[^\n|]*(\|\s*Dimensions:[^\n]*)?/gi, '')
    .replace(/\*/g, '')
    .replace(/`/g, '')
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return dimensions ? `${prose} · ${dimensions}` : prose;
}

export const ChatView: React.FC<ChatViewProps> = ({
  onNavigateToLandmark,
  onOpenFeedback,
  onNavigateWalk,
}) => {
  const [query, setQuery] = useState('');
  const [useSvm, setUseSvm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<ChatResponse | null>(null);
  const [showProbabilities, setShowProbabilities] = useState(false);
  const [highlightedDocId, setHighlightedDocId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const answerRef = useRef<HTMLElement>(null);

  // Keyboard shortcut Ctrl+K or Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Track compact viewport so the placeholder can drop the keyboard hint.
  useEffect(() => {
    const syncViewport = () => setIsCompactViewport(window.innerWidth < 640);
    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

  // On small screens, bring the freshly rendered answer into view.
  useEffect(() => {
    if (!response) return;
    if (window.innerWidth >= 768) return;
    const timer = window.setTimeout(() => {
      answerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [response]);

  const handleRunQuery = async (queryText: string, svmMode: boolean = useSvm) => {
    const trimmed = queryText.trim();
    if (!trimmed || isLoading) return;

    // The walk prompt hands off to the navigation view instead of the chat engine.
    if (trimmed.toLowerCase().includes(WALK_PROMPT)) {
      onNavigateWalk?.('main_gate', 'sports_complex');
      return;
    }

    setIsLoading(true);
    setError(null);
    setQuery(trimmed);
    setShowProbabilities(false);
    setHighlightedDocId(null);

    try {
      const res = await sendChatQuery({ query: trimmed, use_svm: svmMode });
      setResponse(res);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Sputnik could not reach the retrieval engine. Please try again.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleRunQuery(query);
  };

  const toggleModel = () => {
    const nextSvm = !useSvm;
    setUseSvm(nextSvm);
    if (query.trim() && response) {
      handleRunQuery(query, nextSvm);
    }
  };

  const handleCitationClick = (docId: string) => {
    setHighlightedDocId(docId);
    const el = document.getElementById(docId);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Determine if query or response references a map landmark.
  const getAssociatedLandmarkId = (): { id: string; name: string } | null => {
    const textToCheck = `${query} ${response?.answer || ''}`.toLowerCase();
    if (textToCheck.includes('library') || textToCheck.includes('lrc')) {
      return { id: 'library', name: 'Learning Resource Centre (Central Library)' };
    }
    if (
      textToCheck.includes('girls hostel') ||
      textToCheck.includes('gangotri') ||
      /\bgh\b/.test(textToCheck)
    ) {
      return { id: 'gh', name: 'Gangotri Girls Hostel (GH)' };
    }
    if (textToCheck.includes('sports') || textToCheck.includes('gym')) {
      return { id: 'sports_complex', name: 'Sports Complex & Gymnasium' };
    }
    if (textToCheck.includes('computer center') || textToCheck.includes('computer centre')) {
      return { id: 'computer_center', name: 'Computer Centre & Server Labs' };
    }
    if (textToCheck.includes('admin') || textToCheck.includes('director')) {
      return { id: 'admin_block', name: 'Administrative Block & Directorate' };
    }
    return null;
  };

  const associatedLandmark = getAssociatedLandmarkId();
  const activeCategory = (response?.category as MLIntentCategoryName) || 'Campus Facilities & Hostels';
  const categoryTheme = CATEGORY_THEMES[activeCategory] || CATEGORY_THEMES['Campus Facilities & Hostels'];

  const cleanedAnswer = response && !response.is_low_confidence_fallback
    ? splitVerbalizedSummary(stripDomainLine(response.answer || ''))
    : null;

  const hasExcerpts = Boolean(response?.retrieved_excerpts && response.retrieved_excerpts.length > 0);
  const hasSourceLinks = Boolean(response?.sources && response.sources.length > 0);

  return (
    <div className="mx-auto flex w-full max-w-[768px] flex-col gap-6 px-4 pb-20 pt-7">
      {/* Query command box */}
      <section className="flex flex-col gap-3" aria-label="Query Command Section">
        <form onSubmit={handleSubmit} className="relative w-full">
          <div className="flex h-12 w-full items-center gap-2.5 rounded-lg border border-[#A1A1A1] bg-white pl-4 pr-2 shadow-2xs transition-all focus-within:border-[#171717] focus-within:ring-1 focus-within:ring-[#171717] sm:gap-3">
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isCompactViewport
                  ? 'Ask Sputnik about ABV-IIITM...'
                  : 'Ask anything about ABV-IIITM Gwalior... (Press Ctrl+K)'
              }
              aria-label="Ask Sputnik a campus question"
              autoComplete="off"
              spellCheck={false}
              className="min-w-0 flex-1 bg-transparent pr-1 text-[16px] text-[#171717] outline-hidden placeholder-[#888888] sm:text-[15px]"
            />

            <div className="flex shrink-0 items-center gap-2">
              {/* Model switcher pill */}
              <button
                type="button"
                onClick={toggleModel}
                disabled={isLoading}
                title="Toggle between Logistic Regression (8ms) and Calibrated Linear SVM (14ms)"
                className="whitespace-nowrap rounded border border-[#EBEBEB] bg-[#F5F5F5] px-2 py-1 font-mono text-[11px] text-[#4D4D4D] transition-colors hover:bg-[#EBEBEB] disabled:opacity-50 sm:text-[11.5px]"
              >
                <span className="sm:hidden">{useSvm ? 'SVM · 14ms' : 'LogReg · 8ms'}</span>
                <span className="hidden sm:inline">
                  {useSvm ? 'Model: Linear SVM (14ms)' : 'Model: LogReg (8ms)'}
                </span>
              </button>

              {/* Submit button */}
              <button
                type="submit"
                disabled={isLoading || !query.trim()}
                className="flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-[6px] bg-[#171717] text-white transition-all hover:bg-black disabled:pointer-events-none disabled:opacity-40 sm:h-8 sm:w-8"
                aria-label="Submit Query"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Starter prompt chips */}
        <div
          className="scrollbar-none -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          role="region"
          aria-label="Sample Prompts"
        >
          {STARTER_PROMPTS.map((prompt) => {
            const isWalkPrompt = prompt.toLowerCase() === WALK_PROMPT;
            return (
              <button
                key={prompt}
                onClick={() => handleRunQuery(prompt)}
                disabled={isLoading}
                className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-left text-[13px] transition-all disabled:opacity-50 ${
                  query === prompt
                    ? 'border-[#171717] bg-[#171717] text-white'
                    : 'border-[#EBEBEB] bg-white text-[#4D4D4D] hover:border-[#A1A1A1] hover:text-[#171717]'
                }`}
              >
                {isWalkPrompt && <Route className="mr-1 inline h-3 w-3 align-[-1px]" />}
                {prompt}
              </button>
            );
          })}
        </div>
      </section>

      {/* Empty state */}
      {!isLoading && !response && !error && (
        <section className="flex flex-col items-center gap-4 rounded-xl border border-[#EBEBEB] bg-white px-6 py-12 text-center shadow-xs sm:px-10 sm:py-14">
          <div className="flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#EBEBEB] bg-[#FAFAFA] text-[#171717]">
            <BrandMark size={26} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-[22px] font-semibold leading-[28px] tracking-[-0.6px] text-[#171717]">
              How can I help you today?
            </h1>
            <p className="mx-auto max-w-[430px] text-[13.5px] leading-[21px] text-[#666666]">
              Ask about academics, hostels, admissions, administration, or campus events. Every answer is
              grounded in verified ABV-IIITM Gwalior source documents.
            </p>
          </div>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 font-mono text-[10.5px] text-[#888888]">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#EBEBEB] bg-[#FAFAFA] px-2 py-1">
              <BookOpen className="h-3 w-3" />
              1,780 passages
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#EBEBEB] bg-[#FAFAFA] px-2 py-1">
              <Sparkles className="h-3 w-3" />
              Source-cited
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#EBEBEB] bg-[#FAFAFA] px-2 py-1">
              On-device ML
            </span>
          </div>
        </section>
      )}

      {/* Error state */}
      {!isLoading && error && (
        <section
          className="flex items-start gap-2.5 rounded-lg border border-[#F7D4D6] bg-[#FFF5F5] p-3.5 text-[13px] text-[#B42318]"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <div className="font-medium">Could not complete the request</div>
            <p className="mt-0.5 leading-[19px] text-[#8A2C2C]">{error}</p>
          </div>
        </section>
      )}

      {/* Loading skeleton */}
      {isLoading && (
        <div
          className="space-y-4 rounded-lg border border-[#EBEBEB] bg-white p-6 shadow-xs"
          aria-label="Retrieving grounded answer"
          aria-live="polite"
        >
          <div className="flex items-center justify-between">
            <div className="h-6 w-44 animate-pulse rounded-full bg-[#F5F5F5]" />
            <div className="flex gap-2">
              <div className="h-5 w-24 animate-pulse rounded-full bg-[#F5F5F5]" />
              <div className="h-5 w-24 animate-pulse rounded-full bg-[#F5F5F5]" />
            </div>
          </div>
          <div className="space-y-2.5 pt-2">
            <div className="h-4 w-full animate-pulse rounded bg-[#F5F5F5]" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-[#F5F5F5]" />
            <div className="h-4 w-4/6 animate-pulse rounded bg-[#F5F5F5]" />
          </div>
          <div className="font-mono text-[10.5px] uppercase tracking-[0.5px] text-[#A1A1A1]">
            Routing intent · retrieving verified passages
          </div>
        </div>
      )}

      {/* Grounded answer card */}
      {!isLoading && response && (
        <article
          ref={answerRef}
          className="flex scroll-mt-20 flex-col gap-4 rounded-lg border border-[#EBEBEB] bg-white p-5 shadow-xs sm:p-6"
          aria-label="Grounded Answer"
          aria-live="polite"
        >
          <header className="flex flex-wrap items-center justify-between gap-2.5">
            <div
              style={{
                backgroundColor: categoryTheme.bg,
                color: categoryTheme.text,
                borderColor: categoryTheme.border,
              }}
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12.5px] font-medium tracking-[-0.1px]"
            >
              <span
                style={{ backgroundColor: categoryTheme.dot }}
                className="inline-block h-1.5 w-1.5 rounded-full"
              />
              <span>{response.category}</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] sm:text-[11.5px]">
              {response.is_low_confidence_fallback ? (
                <>
                  <span className="rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2 py-0.5 text-[#B45309]">
                    Confidence: {(response.confidence * 100).toFixed(1)}% · Low certainty
                  </span>
                  <span className="rounded-full border border-[#EBEBEB] bg-[#F5F5F5] px-2 py-0.5 text-[#4D4D4D]">
                    Fallback directory
                  </span>
                </>
              ) : (
                <>
                  <span className="rounded-full border border-[#EBEBEB] bg-[#F5F5F5] px-2 py-0.5 text-[#4D4D4D]">
                    Confidence: {(response.confidence * 100).toFixed(1)}%
                  </span>
                  {response.domain_boost_applied && (
                    <span className="rounded-full border border-[#EBEBEB] bg-[#F5F5F5] px-2 py-0.5 text-[#4D4D4D]">
                      Domain boost applied
                    </span>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={() => setShowProbabilities(!showProbabilities)}
                className="flex items-center gap-1 rounded-full border border-[#EBEBEB] bg-[#F5F5F5] px-2 py-0.5 text-[#171717] transition-colors hover:bg-[#EBEBEB]"
                title="View softmax probability distribution across 5 classes"
                aria-expanded={showProbabilities}
              >
                <span>5 Classes</span>
                {showProbabilities ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
            </div>
          </header>

          {/* Probability breakdown drawer */}
          {showProbabilities && response.probabilities && (
            <div className="rounded-md border border-[#EBEBEB] bg-[#FAFAFA] p-3.5 font-mono text-xs">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#888888]">
                Calibrated Class Probabilities ({response.model_type} · {response.latency_ms}ms)
              </div>
              <div className="space-y-1.5">
                {Object.entries(response.probabilities).map(([cat, prob]) => {
                  const isWinner = cat === response.category;
                  const pct = Math.round(prob * 100);
                  return (
                    <div key={cat} className="flex items-center justify-between gap-3">
                      <span className={`truncate ${isWinner ? 'font-semibold text-[#171717]' : 'text-[#666666]'}`}>
                        {cat}
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#EBEBEB] sm:w-24">
                          <div
                            className={`h-full rounded-full ${isWinner ? 'bg-[#171717]' : 'bg-[#A1A1A1]'}`}
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                        <span className="w-9 text-right">{pct}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Answer body */}
          {response.is_low_confidence_fallback ? (
            <div className="flex flex-col gap-3 text-[15px] leading-[24px] text-[#171717]">
              <div className="flex items-start gap-2 rounded-[6px] border border-[#FDE68A] bg-[#FFFBEB] p-3 text-[13.5px] leading-[20px] text-[#92400E]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                <span>
                  Notice: Daily rotating meal menus and dynamic student schedules are managed by student
                  mess committees and are not codified within static ABV-IIITM academic ordinances or
                  institutional portals.
                </span>
              </div>

              <div className="mt-1 flex flex-col gap-2.5">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.5px] text-[#888888]">
                  Campus Hotspot Fallback Directory
                </div>
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  <div className="flex flex-col gap-1.5 rounded-[6px] border border-[#EBEBEB] bg-[#FAFAFA] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-semibold text-[#171717]">
                        Central Mess Committee &amp; Dining Hall
                      </span>
                      <span className="shrink-0 rounded border border-[#EBEBEB] bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#4D4D4D]">
                        Active
                      </span>
                    </div>
                    <p className="text-[12.5px] leading-[18px] text-[#4D4D4D]">
                      Catering Desk Intercom: <span className="font-mono font-medium text-[#171717]">ext #4120</span>
                      <br />
                      Daily whiteboard display at BH / GH dining porch entrance.
                      <br />
                      WhatsApp broadcast: <span className="font-mono text-[#0070F3]">@iiitm_mess_council</span>
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5 rounded-[6px] border border-[#EBEBEB] bg-[#FAFAFA] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-semibold text-[#171717]">
                        Hostel Administration &amp; Chief Warden
                      </span>
                      <span className="shrink-0 rounded border border-[#EBEBEB] bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#4D4D4D]">
                        09:30–17:30
                      </span>
                    </div>
                    <p className="text-[12.5px] leading-[18px] text-[#4D4D4D]">
                      Location: Administrative Complex Ground Floor
                      <br />
                      Office Hours: Mon–Fri, 09:30–17:30 IST
                      <br />
                      Email:{' '}
                      <a href="mailto:mess.council@iiitm.ac.in" className="font-mono text-[#0070F3] hover:underline">
                        mess.council@iiitm.ac.in
                      </a>
                    </p>
                  </div>
                </div>

                {onOpenFeedback && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#EBEBEB] pt-2.5 text-xs">
                    <span className="text-[#888888]">Have an updated menu or circular?</span>
                    <button
                      type="button"
                      onClick={() => onOpenFeedback(query)}
                      className="inline-flex items-center gap-1 font-medium text-[#0070F3] hover:text-[#0761D1]"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                      <span>Contribute in Feedback &amp; Corpus →</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {cleanedAnswer && cleanedAnswer.main ? (
                <MarkdownAnswer content={cleanedAnswer.main} onCitationClick={handleCitationClick} />
              ) : (
                <p className="text-[15px] leading-[24px] text-[#666666]">
                  No grounded passage was returned for this query. Try rephrasing it or browse the verified
                  sources below.
                </p>
              )}

              {/* Raw extracted rows are secondary; keep the card readable by default. */}
              {cleanedAnswer?.summary && (
                <details className="group rounded-md border border-[#EBEBEB] bg-[#FAFAFA]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-[11.5px] font-medium text-[#4D4D4D] transition-colors hover:text-[#171717] [&::-webkit-details-marker]:hidden">
                    <span className="font-mono uppercase tracking-[0.4px]">Extracted row data</span>
                    <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="border-t border-[#EBEBEB] px-3.5 py-3">
                    <MarkdownAnswer
                      content={cleanedAnswer.summary}
                      onCitationClick={handleCitationClick}
                      className="text-[13.5px]"
                    />
                  </div>
                </details>
              )}
            </>
          )}

          {/* Associated campus landmark shortcut */}
          {!response.is_low_confidence_fallback && associatedLandmark && onNavigateToLandmark && (
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[#EBEBEB] pt-3.5">
              <div className="flex items-center gap-2 text-xs text-[#4D4D4D]">
                <MapPin className="h-4 w-4 text-[#0070F3]" />
                <span>
                  Referenced campus landmark: <strong className="text-[#171717]">{associatedLandmark.name}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigateToLandmark(associatedLandmark.id)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0070F3] transition-colors hover:text-[#0761D1]"
              >
                <span>Route on campus map</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </article>
      )}

      {/* Retrieved passages */}
      {!isLoading && response && !response.is_low_confidence_fallback && (hasExcerpts || hasSourceLinks) && (
        <section className="flex flex-col gap-2.5" aria-label="Retrieved Excerpts and Sources">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.6px] text-[#888888]">
              Retrieved passages &amp; verified iiitm.ac.in sources
            </div>
            {hasExcerpts && (
              <span className="rounded-full border border-[#EBEBEB] bg-white px-2 py-0.5 font-mono text-[10.5px] text-[#888888]">
                {response.retrieved_excerpts.length} sources
              </span>
            )}
          </div>

          {hasExcerpts ? (
            <div className="flex flex-col gap-2.5">
              {response.retrieved_excerpts.map((excerpt, index) => {
                const isHighlighted = highlightedDocId === excerpt.doc_id;
                return (
                  <div
                    key={excerpt.doc_id}
                    id={excerpt.doc_id}
                    className={`flex scroll-mt-24 flex-col gap-2 rounded-[6px] border p-3 transition-all ${
                      isHighlighted
                        ? 'border-[#0070F3] bg-[#F0F7FF] ring-1 ring-[#0070F3]'
                        : 'border-[#EBEBEB] bg-[#FAFAFA] hover:border-[#A1A1A1]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="shrink-0 rounded border border-[#EBEBEB] bg-white px-1.5 py-0.5 font-mono text-[11.5px] font-semibold text-[#171717]">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <a
                          href={excerpt.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex min-w-0 items-center gap-1 font-mono text-[12px] font-medium text-[#0070F3] hover:underline"
                          title={excerpt.url}
                        >
                          <span className="truncate">
                            {excerpt.url.replace(/^https?:\/\//, '').replace(/^www\./, '')}
                          </span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      </div>
                      <span
                        className="shrink-0 font-mono text-[10.5px] text-[#888888]"
                        title={`TF-IDF similarity ${excerpt.similarity_score.toFixed(3)} · adjusted ${excerpt.adjusted_score.toFixed(3)}`}
                      >
                        match {excerpt.adjusted_score.toFixed(2)}
                      </span>
                    </div>

                    <p
                      className="line-clamp-2 text-[13px] leading-[19px] text-[#4D4D4D]"
                      title={cleanExcerptText(excerpt.text)}
                    >
                      {cleanExcerptText(excerpt.text)}
                    </p>

                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="min-w-0 truncate rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#888888] ring-1 ring-inset ring-[#EBEBEB]"
                        title={excerpt.doc_id}
                      >
                        {excerpt.doc_id}
                      </span>
                      <span className="shrink-0 text-[10.5px] text-[#A1A1A1]">{excerpt.category}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-2 rounded-md border border-[#EBEBEB] bg-[#FAFAFA] p-3">
              {response.sources.map((source) => (
                <a
                  key={source}
                  href={source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 break-all font-mono text-[12px] text-[#0070F3] hover:underline"
                >
                  <ExternalLink className="h-3 w-3 shrink-0" />
                  <span>{source.replace(/^https?:\/\//, '')}</span>
                </a>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default ChatView;
