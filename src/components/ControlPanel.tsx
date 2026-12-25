import { CheckCircle2, Download, FileArchive, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import type { Dict } from '../i18n';
import type { ScannedPhoto } from '../utils/demoPhoto';
import { formatBytes } from '../utils/exifEngine';

interface ControlPanelProps {
  t: Dict;
  items: ScannedPhoto[];
  active: ScannedPhoto;
  isScrubbing: boolean;
  autoDownload: boolean;
  onToggleAutoDownload: (val: boolean) => void;
  onScrubAll: () => void;
  onDownloadActive: () => void;
  onDownloadZip: () => void;
}

export function ControlPanel({
  t,
  items,
  active,
  isScrubbing,
  autoDownload,
  onToggleAutoDownload,
  onScrubAll,
  onDownloadActive,
  onDownloadZip,
}: ControlPanelProps) {
  const exposedCount = items.filter((x) => x.status !== 'clean').length;
  const cleanCount = items.filter((x) => x.status === 'clean').length;
  const allClean = items.length > 0 && exposedCount === 0;

  const activeTags = active.currentExif.tagCount;
  const activeMetaBytes = active.currentExif.metadataBytes;
  const risk = active.status === 'clean' ? 'clean' : active.currentExif.risk;

  return (
    <aside className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#111216] p-4">
      {/* Audit Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">{t.auditTitle}</span>
        <span
          data-testid="risk-pill"
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
            risk === 'clean'
              ? 'bg-emerald-500/20 text-emerald-300'
              : risk === 'high'
                ? 'bg-rose-500/20 text-rose-300'
                : 'bg-amber-500/20 text-amber-300'
          }`}
        >
          {risk === 'clean' ? <ShieldCheck className="h-3 w-3" /> : <ShieldAlert className="h-3 w-3" />}
          <span>{risk === 'clean' ? t.riskClean : risk === 'high' ? t.riskHigh : t.riskMedium}</span>
        </span>
      </div>

      {/* Live Metrics Grid */}
      <div className="grid grid-cols-1 gap-2">
        <div className="flex items-center justify-between rounded-xl border border-white/8 bg-[#16181e] px-3 py-2.5">
          <span className="text-xs text-zinc-400">{t.statTags}</span>
          <span
            data-testid="stat-tag-count"
            className={`font-mono text-sm font-bold ${
              activeTags > 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {activeTags} {t.tagUnit}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-white/8 bg-[#16181e] px-3 py-2.5">
          <span className="text-xs text-zinc-400">{t.statExifSize}</span>
          <span
            data-testid="stat-exif-bytes"
            className={`font-mono text-sm font-bold ${
              activeMetaBytes > 0 ? 'text-amber-300' : 'text-emerald-400'
            }`}
          >
            {formatBytes(activeMetaBytes)}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-500/8 px-3 py-2.5">
          <span className="text-xs text-emerald-200/80">{t.statServerBytes}</span>
          <span className="font-mono text-sm font-bold text-emerald-300">0 B</span>
        </div>
      </div>

      {/* Auto-download preference */}
      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/8 bg-[#16181e]/70 px-3 py-2 text-xs text-zinc-300">
        <span>{t.autoDownloadLabel}</span>
        <input
          type="checkbox"
          checked={autoDownload}
          onChange={(e) => onToggleAutoDownload(e.target.checked)}
          className="h-4 w-4 accent-emerald-500"
        />
      </label>

      {/* Primary CTA */}
      <div className="mt-1 flex flex-col gap-2">
        {!allClean ? (
          <button
            type="button"
            data-testid="btn-scrub"
            disabled={isScrubbing}
            onClick={onScrubAll}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-extrabold text-[#04140d] shadow-[0_0_24px_rgba(16,185,129,0.28)] transition hover:bg-emerald-400 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {isScrubbing ? t.scrubbingLabel : items.length > 1 ? t.scrubAgainBtn : t.scrubBtn}
            </span>
          </button>
        ) : (
          <button
            type="button"
            data-testid="btn-download-clean"
            onClick={onDownloadActive}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-extrabold text-[#04140d] shadow-[0_0_24px_rgba(16,185,129,0.24)] transition hover:bg-emerald-400"
          >
            <Download className="h-4 w-4" />
            <span>{t.downloadAgainBtn}</span>
          </button>
        )}

        {cleanCount > 1 && (
          <button
            type="button"
            data-testid="btn-download-zip"
            onClick={onDownloadZip}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-2.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/20"
          >
            <FileArchive className="h-4 w-4" />
            <span>
              {t.downloadBatchZipBtn} ({cleanCount})
            </span>
          </button>
        )}
      </div>

      {/* Binary Verification Footer Card */}
      <div
        data-testid="binary-proof"
        className={`mt-auto rounded-xl border p-3 transition-colors ${
          allClean
            ? 'border-emerald-500/35 bg-emerald-500/10'
            : 'border-white/10 bg-[#0c0d10]'
        }`}
      >
        <div className="flex items-center gap-2">
          <CheckCircle2
            className={`h-4 w-4 shrink-0 ${allClean ? 'text-emerald-400' : 'text-zinc-500'}`}
          />
          <span className="font-mono text-[11px] font-bold text-zinc-200">{t.verifiedProofTitle}</span>
        </div>
        <p
          className={`mt-1 font-mono text-[11px] leading-relaxed ${
            allClean ? 'text-emerald-300' : 'text-zinc-400'
          }`}
        >
          {allClean ? t.verifiedProofClean : t.verifiedProofExposed}
        </p>
      </div>
    </aside>
  );
}
