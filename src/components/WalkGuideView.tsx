import React, { useState, useEffect } from 'react';
import {
  ArrowUpDown,
  Bike,
  Flag,
  Footprints,
  ListOrdered,
  Map as MapIcon,
  MapPin,
  Route,
} from 'lucide-react';
import { CAMPUS_LANDMARKS, computeShortestPath } from '../data/campusGraphData';
import { LandmarkCategory, NavigationResponse } from '../types/sputnik';
import { TopologyMapSVG } from './TopologyMapSVG';

interface WalkGuideViewProps {
  initialLandmarkId?: string | null;
}

const CATEGORY_LABELS: Record<LandmarkCategory, string> = {
  gate: 'Entrances',
  academic: 'Academic & Library',
  admin: 'Administration',
  hostel: 'Hostels',
  facility: 'Facilities',
};

const CATEGORY_ORDER: LandmarkCategory[] = ['gate', 'academic', 'admin', 'hostel', 'facility'];

const landmarkName = (id: string, short = true): string => {
  const landmark = CAMPUS_LANDMARKS.find((item) => item.id === id);
  if (!landmark) return id;
  return short ? landmark.shortLabel : landmark.name;
};

export const WalkGuideView: React.FC<WalkGuideViewProps> = ({ initialLandmarkId }) => {
  const [originId, setOriginId] = useState<string>('main_gate');
  const [destinationId, setDestinationId] = useState<string>('sports_complex');
  const [mobilePanel, setMobilePanel] = useState<'map' | 'directions'>('map');
  const [navigationResult, setNavigationResult] = useState<NavigationResponse>(() =>
    computeShortestPath('main_gate', 'sports_complex')
  );

  // If a landmark was passed from ChatView, set it as destination.
  useEffect(() => {
    if (initialLandmarkId) {
      setDestinationId(initialLandmarkId);
      setNavigationResult(computeShortestPath(originId, initialLandmarkId));
    }
  }, [initialLandmarkId, originId]);

  const handleCompute = (from = originId, to = destinationId) => {
    setNavigationResult(computeShortestPath(from, to));
  };

  const handleSwap = () => {
    const newFrom = destinationId;
    const newTo = originId;
    setOriginId(newFrom);
    setDestinationId(newTo);
    handleCompute(newFrom, newTo);
  };

  const handleSelectOrigin = (id: string) => {
    setOriginId(id);
    handleCompute(id, destinationId);
  };

  const handleSelectDestination = (id: string) => {
    setDestinationId(id);
    handleCompute(originId, id);
  };

  const handleResetView = () => {
    setOriginId('main_gate');
    setDestinationId('sports_complex');
    handleCompute('main_gate', 'sports_complex');
  };

  const elevation = navigationResult.elevation_delta_m;

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 pb-20 pt-6">
      {/* Breadcrumb + engine status */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="font-mono text-[11px] uppercase tracking-[0.5px] text-[#888888]">
          Navigation system /{' '}
          <span className="font-semibold text-[#171717]">Campus walk guide</span>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px]">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#BAE6FD] bg-white px-2.5 py-1 text-[#0369A1] shadow-2xs">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#0284C7]" />
            <span>Dijkstra engine online</span>
          </div>
          <span className="text-[#888888]">v2.4.1</span>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[380px_1fr] lg:gap-6">
        {/* Route form */}
        <div className="space-y-4 rounded-lg border border-[#EBEBEB] bg-white p-5 shadow-xs lg:col-start-1 lg:row-start-1">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold tracking-[-0.25px] text-[#171717]">Plan a walking route</h2>
                <p className="mt-0.5 font-mono text-[10.5px] uppercase tracking-[0.4px] text-[#888888]">
                  14 landmarks · shortest paved path
                </p>
              </div>
              <span className="rounded border border-[#EBEBEB] bg-[#FAFAFA] px-1.5 py-0.5 font-mono text-[10px] text-[#888888]">
                Dijkstra
              </span>
            </div>

            {/* Origin select */}
            <div>
              <label htmlFor="origin-select" className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.5px] text-[#888888]">
                Origin
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#888888]" />
                <select
                  id="origin-select"
                  value={originId}
                  onChange={(e) => {
                    setOriginId(e.target.value);
                    handleCompute(e.target.value, destinationId);
                  }}
                  className="h-10 w-full truncate rounded-md border border-[#EBEBEB] bg-white pl-9 pr-3 text-[13px] text-[#171717] outline-hidden transition-colors focus:border-[#171717] focus:ring-1 focus:ring-[#171717]"
                >
                  {CATEGORY_ORDER.map((category) => {
                    const options = CAMPUS_LANDMARKS.filter((landmark) => landmark.category === category);
                    if (options.length === 0) return null;
                    return (
                      <optgroup key={category} label={CATEGORY_LABELS[category]}>
                        {options.map((landmark) => (
                          <option key={landmark.id} value={landmark.id}>
                            {landmark.shortLabel}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
              </div>
            </div>

            {/* Destination select + swap */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="dest-select" className="block font-mono text-[10.5px] uppercase tracking-[0.5px] text-[#888888]">
                  Destination
                </label>
                <button
                  type="button"
                  onClick={handleSwap}
                  className="flex items-center gap-1 font-mono text-[10.5px] text-[#0070F3] transition-colors hover:text-[#0761D1]"
                  title="Swap origin and destination"
                >
                  <ArrowUpDown className="h-3 w-3" />
                  <span>Swap</span>
                </button>
              </div>
              <div className="relative">
                <Flag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#888888]" />
                <select
                  id="dest-select"
                  value={destinationId}
                  onChange={(e) => {
                    setDestinationId(e.target.value);
                    handleCompute(originId, e.target.value);
                  }}
                  className="h-10 w-full truncate rounded-md border border-[#EBEBEB] bg-white pl-9 pr-3 text-[13px] text-[#171717] outline-hidden transition-colors focus:border-[#171717] focus:ring-1 focus:ring-[#171717]"
                >
                  {CATEGORY_ORDER.map((category) => {
                    const options = CAMPUS_LANDMARKS.filter((landmark) => landmark.category === category);
                    if (options.length === 0) return null;
                    return (
                      <optgroup key={category} label={CATEGORY_LABELS[category]}>
                        {options.map((landmark) => (
                          <option key={landmark.id} value={landmark.id}>
                            {landmark.shortLabel}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleCompute()}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#171717] text-[12.5px] font-semibold text-white transition-all hover:bg-[#2E2E2E] active:scale-[0.99]"
            >
              <Route className="h-3.5 w-3.5" />
              <span>Get walking route</span>
            </button>
          </div>

          {/* Route summary */}
          <div className="space-y-3 rounded-lg border border-[#EBEBEB] bg-white p-5 shadow-xs lg:col-start-1 lg:row-start-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate font-mono text-[10.5px] uppercase tracking-[0.4px] text-[#888888]">
                  {landmarkName(navigationResult.origin)} → {landmarkName(navigationResult.destination)}
                </div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-[27px] font-semibold leading-none tracking-[-0.9px] text-[#171717]">
                    {navigationResult.distance_meters}
                  </span>
                  <span className="text-[12.5px] text-[#888888]">meters</span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[12px] text-[#666666]">
                  <Footprints className="h-3.5 w-3.5 text-[#888888]" />
                  <span>
                    ~{navigationResult.estimated_minutes} min walk · {navigationResult.legs_count} legs
                  </span>
                </div>
              </div>

              <span className="shrink-0 rounded-full border border-[#BAE6FD] bg-[#E0F2FE] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#0369A1]">
                Optimal
              </span>
            </div>

            <div className="rounded border border-[#EBEBEB] bg-[#F5F5F5] px-2.5 py-2 font-mono text-[11px] leading-[18px] text-[#0070F3]">
              {navigationResult.path_nodes
                .map((id) => landmarkName(id))
                .join(' → ')}
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-[#EBEBEB] pt-2.5 text-[11px] font-mono">
              <div>
                <span className="block text-[9.5px] text-[#888888]">Surface</span>
                <span className="font-semibold text-[#171717]">
                  {navigationResult.paved_percentage ?? 100}% paved
                </span>
              </div>
              <div>
                <span className="block text-[9.5px] text-[#888888]">Shade factor</span>
                <span className="font-semibold text-[#171717]">{navigationResult.shade_factor_percentage}%</span>
              </div>
              <div>
                <span className="block text-[9.5px] text-[#888888]">Elevation Δ</span>
                <span className="font-semibold text-[#171717]">
                  {elevation > 0 ? '+' : ''}
                  {elevation}m
                </span>
              </div>
            </div>
          </div>

          {/* Mobile panel switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-md border border-[#EBEBEB] bg-[#F5F5F5] p-1 lg:hidden">
            <button
              type="button"
              onClick={() => setMobilePanel('map')}
              aria-pressed={mobilePanel === 'map'}
              className={`flex h-8 items-center justify-center gap-1.5 rounded text-[12px] font-medium transition-all ${
                mobilePanel === 'map' ? 'bg-[#171717] text-white shadow-xs' : 'text-[#4D4D4D]'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Campus map
            </button>
            <button
              type="button"
              onClick={() => setMobilePanel('directions')}
              aria-pressed={mobilePanel === 'directions'}
              className={`flex h-8 items-center justify-center gap-1.5 rounded text-[12px] font-medium transition-all ${
                mobilePanel === 'directions' ? 'bg-[#171717] text-white shadow-xs' : 'text-[#4D4D4D]'
              }`}
            >
              <ListOrdered className="h-3.5 w-3.5" />
              Turn directions
            </button>
          </div>

          {/* Mobile: map appears directly below the panel switcher */}
          <div
            className={`w-full lg:col-start-2 lg:row-start-1 lg:row-span-4 ${
              mobilePanel === 'map' ? 'block' : 'hidden lg:block'
            }`}
          >
            <TopologyMapSVG
              navigationResult={navigationResult}
              onSelectOrigin={handleSelectOrigin}
              onSelectDestination={handleSelectDestination}
              onResetView={handleResetView}
            />
          </div>

          {/* Turn-by-turn stepper */}
          <div
            className={`space-y-4 rounded-lg border border-[#EBEBEB] bg-white p-5 shadow-xs lg:col-start-1 lg:row-start-3 ${
              mobilePanel === 'directions' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="font-semibold uppercase tracking-[0.5px] text-[#4D4D4D]">
                Turn-by-turn directions
              </span>
              <span className="text-[#888888]">{navigationResult.legs_count} legs</span>
            </div>

            <div className="space-y-5">
              {navigationResult.instructions.map((inst, index) => {
                const isLast = index === navigationResult.instructions.length - 1;
                return (
                  <div key={inst.step} className="relative flex items-start gap-3">
                    {!isLast && (
                      <span
                        className="absolute bottom-[-22px] left-[9px] top-[22px] w-px bg-[#E5E5E5]"
                        aria-hidden="true"
                      />
                    )}
                    <div className="relative z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#171717] font-mono text-[10.5px] font-bold text-white">
                      {inst.step}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
                      <p className="text-[12.5px] leading-[19px] text-[#171717]">{inst.instructionText}</p>
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                        <span className="rounded border border-[#EBEBEB] bg-[#F5F5F5] px-1.5 py-0.5 text-[#555555]">
                          {inst.distanceMeters}m · ~{inst.estimatedMinutes} min
                        </span>
                        <span className="text-[#888888]">{inst.pathTypeNote}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pedestrian advisory */}
          <div className="flex items-start gap-2.5 rounded-lg border border-[#EBEBEB] bg-white p-3.5 text-[#666666] lg:col-start-1 lg:row-start-4">
            <Bike className="mt-0.5 h-4 w-4 shrink-0 text-[#888888]" />
            <p className="text-[11px] leading-[17px]">
              Cycle racks are available at Main Gate and the Sports Pavilion. Interior corridors are paved
              and solar-lit; walking is recommended after dusk.
            </p>
          </div>
      </div>
    </div>
  );
};

export default WalkGuideView;
