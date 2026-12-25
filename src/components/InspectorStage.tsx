import {
  AlertTriangle,
  Camera,
  Clock,
  Cpu,
  ImagePlus,
  MapPin,
  Mountain,
  Maximize2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type { Dict } from '../i18n';
import type { ScannedPhoto } from '../utils/demoPhoto';
import { formatBytes } from '../utils/exifEngine';

interface InspectorStageProps {
  t: Dict;
  items: ScannedPhoto[];
  selectedId: string;
  onSelect: (id: string) => void;
  onAddMoreClick: () => void;
}

export function InspectorStage({
  t,
  items,
  selectedId,
  onSelect,
  onAddMoreClick,
}: InspectorStageProps) {
  const active = items.find((x) => x.id === selectedId) ?? items[0];
  if (!active) return null;

  const isClean = active.status === 'clean';
  const isHighRisk = !isClean && active.currentExif.risk === 'high';
  const orig = active.originalExif;

  const cameraLine = [orig.fNumber, orig.exposureTime, orig.iso ? `ISO ${orig.iso}` : undefined]
    .filter(Boolean)
    .join(' · ');

  const deviceLine = [orig.make, orig.model].filter(Boolean).join(' ');
  const dimsText =
    orig.width && orig.height
      ? `${orig.width}×${orig.height} · ${formatBytes(isClean && active.cleanBytes ? active.cleanBytes : active.originalBytes)}`
      : formatBytes(active.originalBytes);

  const rows: {
    icon: typeof MapPin;
    label: string;
    value?: string;
    critical?: boolean;
    preserved?: boolean;
  }[] = [
    {
      icon: MapPin,
      label: t.fieldGps,
      value: orig.gps?.formatted,
      critical: true,
    },
    {
      icon: Mountain,
      label: t.fieldAltitude,
      value: orig.gps?.altitudeMeters !== undefined ? `${orig.gps.altitudeMeters} m` : undefined,
      critical: true,
    },
    {
      icon: Smartphone,
      label: t.fieldDevice,
      value: deviceLine || undefined,
    },
    {
      icon: Clock,
      label: t.fieldDate,
      value: orig.dateTimeOriginal,
    },
    {
      icon: Cpu,
      label: t.fieldSoftware,
      value: orig.software,
    },
    {
      icon: Camera,
      label: t.fieldCamera,
      value: cameraLine || orig.lensModel,
    },
    {
      icon: Maximize2,
      label: t.fieldResolution,
      value: dimsText,
      preserved: true,
    },
  ];

  return (
    <section className="flex flex-col gap-3">
      {/* Dramatic Red Danger <-> Emerald Clean Status Banner */}
      <div
        data-testid="status-banner"
        data-status={isClean ? 'clean' : active.currentExif.risk}
        className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition-all duration-300 ${
          isClean
            ? 'border-emerald-500/45 bg-emerald-500/12 shadow-[0_0_28px_rgba(16,185,129,0.12)]'
            : isHighRisk
              ? 'border-rose-500/50 bg-rose-500/12 shadow-[0_0_28px_rgba(244,63,94,0.14)]'
              : 'border-amber-500/45 bg-amber-500/12'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
              isClean
                ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                : isHighRisk
                  ? 'border-rose-400/40 bg-rose-500/20 text-rose-300'
                  : 'border-amber-400/40 bg-amber-500/20 text-amber-300'
            }`}
          >
            {isClean ? <ShieldCheck className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {!isClean && isHighRisk && (
                <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-rose-500" />
              )}
              <h2
                data-testid="status-title"
                className={`truncate text-sm font-extrabold tracking-tight sm:text-base ${
                  isClean ? 'text-emerald-300' : isHighRisk ? 'text-rose-300' : 'text-amber-300'
                }`}
              >
                {isClean ? t.cleanTitle : isHighRisk ? t.warningTitle : t.warningMediumTitle}
              </h2>
            </div>
            <p className="truncate text-xs text-zinc-300">
              {isClean ? t.cleanSub : isHighRisk ? t.warningSub : t.warningMediumSub}
            </p>
          </div>
        </div>

        <div className="hidden shrink-0 flex-col items-end font-mono sm:flex">
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
              isClean
                ? 'bg-emerald-500/20 text-emerald-300'
                : isHighRisk
                  ? 'bg-rose-500/25 text-rose-200'
                  : 'bg-amber-500/20 text-amber-200'
            }`}
          >
            {isClean
              ? '0 APP1 · 0 GPS'
              : `${active.currentExif.tagCount} ${t.tagUnit} · ${formatBytes(active.currentExif.metadataBytes)}`}
          </span>
          <span className="mt-0.5 text-[10px] text-zinc-400 truncate max-w-[180px]">{active.name}</span>
        </div>
      </div>

      {/* Main Split Stage: Preview+Radar (left) & Binary EXIF Table (right) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[240px_1fr]">
        {/* Left: Photo Preview + Offline Coordinate Radar */}
        <div className="flex flex-col gap-3">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#111216]">
            <img
              src={active.previewUrl}
              alt={active.name}
              className="h-[190px] w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-[11px] text-zinc-200">{active.name}</span>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                    isClean
                      ? 'bg-emerald-500/25 text-emerald-300'
                      : 'bg-rose-500/30 text-rose-200'
                  }`}
                >
                  {isClean ? 'CLEAN' : 'EXIF'}
                </span>
              </div>
            </div>
          </div>

          {/* Offline SVG GPS Coordinate Radar Card (0 external requests) */}
          <div
            data-testid="gps-radar-card"
            className={`relative overflow-hidden rounded-2xl border p-3 transition-colors duration-300 ${
              isClean
                ? 'border-emerald-500/30 bg-[#0d1714]'
                : orig.gps
                  ? 'border-rose-500/35 bg-[#170e12]'
                  : 'border-white/10 bg-[#111216]'
            }`}
          >
            <div className="flex items-center justify-between font-mono text-[10px] font-bold tracking-wider">
              <span
                className={
                  isClean ? 'text-emerald-300' : orig.gps ? 'text-rose-300' : 'text-zinc-400'
                }
              >
                {isClean ? t.radarClean : orig.gps ? t.radarExposed : t.radarNoGps}
              </span>
              <span className="text-zinc-500">{active.locationLabel ?? 'WGS84'}</span>
            </div>

            <div className="relative mt-2 h-[142px] w-full overflow-hidden rounded-xl border border-white/10 bg-[#09090b]">
              <svg viewBox="0 0 220 142" className="h-full w-full" aria-hidden="true">
                {/* Dark tactical grid */}
                <defs>
                  <pattern id="radarGrid" width="22" height="22" patternUnits="userSpaceOnUse">
                    <path
                      d="M 22 0 L 0 0 0 22"
                      fill="none"
                      stroke="rgba(255,255,255,0.06)"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>
                <rect width="220" height="142" fill="url(#radarGrid)" />
                {/* Stylized roads / coastline vectors */}
                <path
                  d="M 0 98 Q 68 88 122 104 T 220 82"
                  fill="none"
                  stroke={isClean ? 'rgba(16,185,129,0.22)' : 'rgba(244,63,94,0.25)'}
                  strokeWidth="2"
                />
                <path
                  d="M 35 0 L 92 142 M 155 0 L 128 142 M 0 46 L 220 56"
                  fill="none"
                  stroke="rgba(255,255,255,0.07)"
                  strokeWidth="1.2"
                />
                {/* Radar rings */}
                <circle
                  cx="110"
                  cy="68"
                  r="48"
                  fill="none"
                  stroke={isClean ? 'rgba(16,185,129,0.2)' : 'rgba(244,63,94,0.24)'}
                  strokeDasharray="3 4"
                />
                <circle
                  cx="110"
                  cy="68"
                  r="26"
                  fill={isClean ? 'rgba(16,185,129,0.12)' : 'rgba(244,63,94,0.16)'}
                  stroke={isClean ? 'rgba(16,185,129,0.45)' : 'rgba(244,63,94,0.55)'}
                  strokeWidth="1.2"
                />
                {!isClean && orig.gps ? (
                  <>
                    <line x1="110" y1="12" x2="110" y2="124" stroke="rgba(244,63,94,0.3)" strokeWidth="1" />
                    <line x1="36" y1="68" x2="184" y2="68" stroke="rgba(244,63,94,0.3)" strokeWidth="1" />
                    <circle cx="110" cy="68" r="6" fill="#f43f5e" stroke="#fff" strokeWidth="2" />
                  </>
                ) : (
                  <circle cx="110" cy="68" r="7" fill="#10b981" stroke="#052e16" strokeWidth="2" />
                )}
              </svg>

              <div className="absolute inset-x-2 bottom-2 rounded-lg border border-white/10 bg-[#09090b]/90 px-2.5 py-1 text-center font-mono text-[11px] font-semibold">
                {isClean ? (
                  <span className="text-emerald-300">0.0000° · GPS WIPED</span>
                ) : orig.gps ? (
                  <span data-testid="gps-coords-text" className="text-rose-300">
                    {orig.gps.formatted}
                  </span>
                ) : (
                  <span className="text-zinc-400">—</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Binary EXIF Field Inspector Table */}
        <div
          data-testid="exif-table"
          className="flex flex-col rounded-2xl border border-white/10 bg-[#111216] p-3.5"
        >
          <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2">
            <span className="text-xs font-bold tracking-wide text-zinc-200">{t.exifInspectorTitle}</span>
            <span className="font-mono text-[10px] text-zinc-400">
              {isClean ? 'APP1: 0 B' : `APP1: ${formatBytes(orig.metadataBytes)}`}
            </span>
          </div>

          <div className="flex flex-1 flex-col justify-between gap-1.5">
            {rows.map((row) => {
              const Icon = row.icon;
              const hadValue = Boolean(row.value);
              const isWiped = isClean && hadValue && !row.preserved;

              return (
                <div
                  key={row.label}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 transition-colors ${
                    isWiped
                      ? 'border-emerald-500/20 bg-emerald-500/6'
                      : !isClean && hadValue && row.critical
                        ? 'border-rose-500/30 bg-rose-500/10'
                        : 'border-white/5 bg-[#16181e]/75'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isWiped
                          ? 'text-emerald-400'
                          : !isClean && hadValue && row.critical
                            ? 'text-rose-400'
                            : 'text-zinc-400'
                      }`}
                    />
                    <span className="text-xs text-zinc-400">{row.label}</span>
                  </div>

                  <div className="flex items-center gap-1.5 min-w-0">
                    {row.preserved ? (
                      <>
                        <span className="truncate font-mono text-[11px] font-semibold text-zinc-200">
                          {row.value}
                        </span>
                        <span className="shrink-0 rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[9px] font-bold text-zinc-300">
                          {t.preservedBadge}
                        </span>
                      </>
                    ) : isWiped ? (
                      <>
                        <span className="hidden truncate font-mono text-[11px] text-zinc-500 line-through sm:inline max-w-[125px]">
                          {row.value}
                        </span>
                        <span className="shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                          {t.wipedBadge}
                        </span>
                      </>
                    ) : hadValue ? (
                      <span
                        className={`truncate font-mono text-[11px] font-semibold max-w-[195px] ${
                          row.critical ? 'text-rose-300' : 'text-zinc-100'
                        }`}
                      >
                        {row.value}
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] text-zinc-500">{t.notFound}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact Batch Tray */}
      <div className="flex items-center gap-2 overflow-x-auto rounded-2xl border border-white/10 bg-[#111216] px-3 py-2">
        {items.map((item) => {
          const selected = item.id === active.id;
          const clean = item.status === 'clean';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`flex shrink-0 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition ${
                selected
                  ? 'border-white/25 bg-white/8'
                  : 'border-white/5 bg-[#16181e] hover:border-white/15'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${clean ? 'bg-emerald-400' : 'bg-rose-500'}`}
              />
              <span className="max-w-[140px] truncate font-mono text-[11px] text-zinc-200">
                {item.name}
              </span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                  clean ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {clean ? '0 EXIF' : `${item.currentExif.tagCount}`}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onAddMoreClick}
          className="ml-auto flex shrink-0 items-center gap-1.5 rounded-xl border border-dashed border-white/15 bg-transparent px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-emerald-400/50 hover:text-emerald-300"
        >
          <ImagePlus className="h-3.5 w-3.5" />
          <span>{t.addMore}</span>
        </button>
      </div>
    </section>
  );
}
