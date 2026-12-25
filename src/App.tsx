import { useRef, useState } from 'react';
import JSZip from 'jszip';
import { EyeOff, MapPinOff, ShieldCheck, Upload } from 'lucide-react';
import { ControlPanel } from './components/ControlPanel';
import { InspectorStage } from './components/InspectorStage';
import { TopBar } from './components/TopBar';
import { detectInitialLang, I18N, type Lang } from './i18n';
import {
  generateDemoGeoTaggedPhoto,
  inspectUploadedFile,
  scrubPhotoToCleanJpeg,
  type ScannedPhoto,
} from './utils/demoPhoto';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => detectInitialLang());
  const [items, setItems] = useState<ScannedPhoto[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [autoDownload, setAutoDownload] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const t = I18N[lang];

  const handleLangChange = (next: Lang) => {
    setLang(next);
    try {
      localStorage.setItem('dervis-gizli-lang', next);
    } catch {
      // ignore
    }
    const url = new URL(window.location.href);
    url.searchParams.set('lang', next);
    window.history.replaceState({}, '', url.toString());
  };

  const handleClear = () => {
    for (const item of items) {
      URL.revokeObjectURL(item.previewUrl);
    }
    setItems([]);
    setSelectedId('');
  };

  const handleLoadDemo = async () => {
    const demo = await generateDemoGeoTaggedPhoto();
    setItems([demo]);
    setSelectedId(demo.id);
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const loaded: ScannedPhoto[] = [];
    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i];
      if (!f.type.startsWith('image/') && !/\.(jpe?g|png|webp)$/i.test(f.name)) continue;
      try {
        loaded.push(await inspectUploadedFile(f));
      } catch {
        // skip unreadable files
      }
    }
    if (loaded.length > 0) {
      setItems((prev) => [...prev, ...loaded]);
      setSelectedId(loaded[0].id);
    }
  };

  const downloadCleanBatch = async (ready: ScannedPhoto[]) => {
    if (ready.length === 0) return;
    if (ready.length === 1 && ready[0].cleanBlob && ready[0].cleanName) {
      triggerDownload(ready[0].cleanBlob, ready[0].cleanName);
      return;
    }
    const zip = new JSZip();
    const used = new Set<string>();
    for (const item of ready) {
      if (!item.cleanBlob || !item.cleanName) continue;
      let name = item.cleanName;
      let n = 1;
      while (used.has(name)) {
        const dot = item.cleanName.lastIndexOf('.');
        name = `${item.cleanName.slice(0, dot)}-${n}${item.cleanName.slice(dot)}`;
        n++;
      }
      used.add(name);
      zip.file(name, item.cleanBlob);
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    triggerDownload(zipBlob, t.zipFilename);
  };

  const handleScrubAll = async () => {
    if (items.length === 0 || isScrubbing) return;
    setIsScrubbing(true);
    try {
      const cleaned: ScannedPhoto[] = [];
      for (const item of items) {
        if (item.status === 'clean' && item.cleanBlob) {
          cleaned.push(item);
        } else {
          cleaned.push(await scrubPhotoToCleanJpeg(item));
        }
      }
      setItems(cleaned);
      if (autoDownload) {
        await downloadCleanBatch(cleaned);
      }
    } finally {
      setIsScrubbing(false);
    }
  };

  const cleanItems = items.filter((x) => x.status === 'clean' && x.cleanBlob);
  const active = items.find((x) => x.id === selectedId) ?? items[0];

  return (
    <div className="studio-grid-bg flex min-h-screen flex-col">
      <TopBar
        lang={lang}
        t={t}
        onLangChange={handleLangChange}
        onLoadDemo={handleLoadDemo}
        onClear={handleClear}
        onDownload={() => downloadCleanBatch(cleanItems)}
        hasItems={items.length > 0}
        hasClean={cleanItems.length > 0}
        cleanCount={cleanItems.length}
      />

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-3.5">
        {!active ? (
          <div className="my-auto flex flex-col items-center text-center">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-rose-500/35 bg-rose-500/12 px-3 py-1 font-mono text-xs font-semibold text-rose-300">
              <MapPinOff className="h-3.5 w-3.5" />
              <span>EXIF · GPS · APP1 / APP13</span>
            </div>

            <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight text-zinc-100 sm:text-4xl">
              {t.heroTitleA}{' '}
              <span className="text-rose-400">{t.heroTitleAccent}</span>{' '}
              {t.heroTitleB}
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm text-zinc-400 sm:text-base">{t.heroSub}</p>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleFiles(e.dataTransfer.files);
              }}
              className={`mt-6 flex w-full max-w-2xl flex-col items-center rounded-2xl border-2 border-dashed p-8 transition ${
                dragActive
                  ? 'border-emerald-400 bg-emerald-500/10'
                  : 'border-white/15 bg-[#111216]/90 hover:border-rose-500/45'
              }`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/35 bg-rose-500/12 text-rose-400">
                <EyeOff className="h-7 w-7" />
              </div>
              <div className="mt-4 text-base font-bold text-zinc-100">{t.dropTitle}</div>
              <div className="mt-1 font-mono text-xs text-zinc-400">{t.dropSub}</div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/8 px-5 py-2.5 text-sm font-bold text-zinc-100 transition hover:bg-white/14"
                >
                  <Upload className="h-4 w-4" />
                  <span>{t.selectFiles}</span>
                </button>
                <button
                  type="button"
                  data-testid="btn-hero-demo"
                  onClick={handleLoadDemo}
                  className="flex items-center gap-2 rounded-xl bg-rose-500 px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_0_24px_rgba(244,63,94,0.3)] transition hover:bg-rose-400"
                >
                  <MapPinOff className="h-4 w-4" />
                  <span>{t.loadDemoHero}</span>
                </button>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 font-mono text-xs text-zinc-400">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>{t.privacyFoot}</span>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-[1fr_300px]">
            <InspectorStage
              t={t}
              items={items}
              selectedId={active.id}
              onSelect={setSelectedId}
              onAddMoreClick={() => fileInputRef.current?.click()}
            />
            <ControlPanel
              t={t}
              items={items}
              active={active}
              isScrubbing={isScrubbing}
              autoDownload={autoDownload}
              onToggleAutoDownload={setAutoDownload}
              onScrubAll={handleScrubAll}
              onDownloadActive={() =>
                active.cleanBlob && active.cleanName && triggerDownload(active.cleanBlob, active.cleanName)
              }
              onDownloadZip={() => downloadCleanBatch(cleanItems)}
            />
          </div>
        )}
      </main>
    </div>
  );
}
