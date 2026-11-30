import { useEffect, useState } from 'react';
import { CloudDownload, RefreshCw, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { convertFileSrc } from '@tauri-apps/api/core';
import { appDataDir, join } from '@tauri-apps/api/path';
import {
    AudioPackItem,
    ImagePackItem,
    PackDownloadProgress,
    fetchAudioPacksCatalog,
    fetchImagePacksCatalog,
    downloadAudioPack,
    downloadImagePack,
} from '../../utils/mediaPackDownloader';
import { useAppState } from '../../contexts/AppStateContext';

interface MediaPackCatalogPanelProps {
    kind: 'audio' | 'image';
}

const MediaPackCatalogPanel = ({ kind }: MediaPackCatalogPanelProps) => {
    const { setSettings } = useAppState();
    const [loadingCatalog, setLoadingCatalog] = useState(false);
    const [catalogError, setCatalogError] = useState<string | null>(null);
    const [audioPacks, setAudioPacks] = useState<AudioPackItem[]>([]);
    const [imagePacks, setImagePacks] = useState<ImagePackItem[]>([]);
    const [downloadingId, setDownloadingId] = useState<string | null>(null);
    const [progress, setProgress] = useState<PackDownloadProgress | null>(null);
    const [lastResultMsg, setLastResultMsg] = useState<string | null>(null);

    const loadCatalog = async () => {
        setLoadingCatalog(true);
        setCatalogError(null);
        try {
            if (kind === 'audio') {
                const list = await fetchAudioPacksCatalog();
                setAudioPacks(list);
            } else {
                const list = await fetchImagePacksCatalog();
                setImagePacks(list);
            }
        } catch (err) {
            setCatalogError(
                `Gagal memuat katalog CDN (${err instanceof Error ? err.message : String(err)}). Pastikan PC terhubung ke internet.`
            );
        } finally {
            setLoadingCatalog(false);
        }
    };

    useEffect(() => {
        loadCatalog();
    }, [kind]);

    const handleDownloadAudio = async (pack: AudioPackItem) => {
        if (downloadingId) return;
        setDownloadingId(pack.id);
        setLastResultMsg(null);
        setProgress({
            completed: 0,
            total: pack.tracks.length,
            currentLabel: 'Memulai unduhan...',
            succeeded: 0,
            failed: [],
            totalBytes: 0,
        });
        const res = await downloadAudioPack(pack, setProgress);
        setDownloadingId(null);
        // Notify AudioSettingsForm to re-scan audio files immediately
        window.dispatchEvent(new Event('jws-audio-pack-updated'));
        const mb = (res.totalBytes / (1024 * 1024)).toFixed(2);
        setLastResultMsg(
            `Paket "${pack.title}": ${res.succeeded}/${res.total} file berhasil disimpan ke jws-assets/audio/ (${mb} MB).` +
                (res.failed.length > 0 ? ` (${res.failed.length} gagal)` : '')
        );
    };

    const handleDownloadImage = async (pack: ImagePackItem) => {
        if (downloadingId) return;
        setDownloadingId(pack.id);
        setLastResultMsg(null);
        setProgress({
            completed: 0,
            total: pack.assets.length,
            currentLabel: 'Memulai unduhan...',
            succeeded: 0,
            failed: [],
            totalBytes: 0,
        });
        const res = await downloadImagePack(pack, setProgress);
        setDownloadingId(null);

        // Auto-map ALL downloaded images into media/slides/brand slots with playable asset:// URLs
        if (res.downloadedAssets.length > 0) {
            const baseDir = await appDataDir();
            const resolvedList = await Promise.all(
                res.downloadedAssets.map(async (asset) => {
                    const fullPath = await join(baseDir, asset.relPath);
                    return {
                        ...asset,
                        fileName: asset.relPath.split('/').pop() || asset.relPath,
                        assetUrl: convertFileSrc(fullPath),
                    };
                })
            );

            setSettings((prev) => {
                const nextMedia = { ...prev.media };
                const nextBrand = { ...prev.brand };
                const existingSlides = [...(prev.slides?.slides || [])];
                const tartilImgs = [...(prev.media?.tartilImages || [])];
                const tarhimImgs = [...(prev.media?.tarhimImages || [])];

                for (const asset of resolvedList) {
                    switch (asset.target) {
                        case 'slide_image':
                            if (!existingSlides.some((s) => s.content === asset.fileName)) {
                                existingSlides.push({
                                    id: `cdn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                                    type: 'image',
                                    content: asset.fileName,
                                    duration: asset.duration || 12,
                                    enabled: true,
                                    title: asset.title,
                                });
                            }
                            break;
                        case 'tartil_image':
                            if (!tartilImgs.includes(asset.assetUrl)) tartilImgs.push(asset.assetUrl);
                            nextMedia.tartilImages = tartilImgs;
                            nextMedia.tartilImage = tartilImgs[0];
                            break;
                        case 'tarhim_image':
                            if (!tarhimImgs.includes(asset.assetUrl)) tarhimImgs.push(asset.assetUrl);
                            nextMedia.tarhimImages = tarhimImgs;
                            nextMedia.tarhimImage = tarhimImgs[0];
                            break;
                        case 'doa_adzan':
                            nextMedia.doaAdzanImage = asset.assetUrl;
                            break;
                        case 'khutbah_jumat':
                            nextMedia.khutbahJumatImage = asset.assetUrl;
                            break;
                        case 'khutbah_idul_fitri':
                            nextMedia.khutbahIdulFitriImage = asset.assetUrl;
                            break;
                        case 'khutbah_idul_adha':
                            nextMedia.khutbahIdulAdhaImage = asset.assetUrl;
                            break;
                        case 'ceramah_tarawih':
                            nextMedia.ceramahTarawihImage = asset.assetUrl;
                            break;
                        case 'sholat_5_waktu':
                            nextMedia.sholat5WaktuImage = asset.assetUrl;
                            break;
                        case 'sholat_jumat':
                            nextMedia.sholatJumatImage = asset.assetUrl;
                            break;
                        case 'sholat_idul_fitri':
                            nextMedia.sholatIdulFitriImage = asset.assetUrl;
                            break;
                        case 'sholat_idul_adha':
                            nextMedia.sholatIdulAdhaImage = asset.assetUrl;
                            break;
                        case 'sholat_tarawih_witir':
                            nextMedia.sholatTarawihWitirImage = asset.assetUrl;
                            break;
                        case 'logo':
                            nextBrand.logo = asset.assetUrl;
                            break;
                    }
                }
                return {
                    ...prev,
                    brand: nextBrand,
                    media: nextMedia,
                    slides: {
                        ...prev.slides,
                        slides: existingSlides,
                    },
                };
            });
        }

        const mb = (res.totalBytes / (1024 * 1024)).toFixed(2);
        setLastResultMsg(
            `Paket "${pack.title}": ${res.succeeded}/${res.total} gambar berhasil disimpan & diterapkan (${mb} MB).` +
                (res.failed.length > 0 ? ` (${res.failed.length} gagal)` : '')
        );
    };

    const packs = kind === 'audio' ? audioPacks : imagePacks;
    const accentClasses =
        kind === 'audio'
            ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300'
            : 'bg-purple-500/10 border-purple-500/30 text-purple-300';
    const btnClasses =
        kind === 'audio'
            ? 'bg-indigo-500 hover:bg-indigo-400'
            : 'bg-purple-500 hover:bg-purple-400';

    return (
        <div className={`p-5 rounded-2xl border space-y-4 ${accentClasses}`}>
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h4 className="font-bold flex items-center gap-2 text-base">
                        <CloudDownload className="w-5 h-5" />
                        {kind === 'audio'
                            ? 'Paket Audio Sholat 1-Klik (CDN Al-Gaffar)'
                            : 'Paket Gambar Latar Masjid 1-Klik (CDN Al-Gaffar)'}
                    </h4>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                        Terhubung langsung ke katalog resmi <code>algaffartv-ops/releases</code> — unduhan dijalankan lewat backend Rust (bebas CORS).
                    </p>
                </div>
                <button
                    type="button"
                    onClick={loadCatalog}
                    disabled={loadingCatalog || !!downloadingId}
                    className="px-3 py-2 rounded-xl bg-black/30 hover:bg-black/50 border border-white/10 text-xs font-bold flex items-center gap-1.5 text-white disabled:opacity-50"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingCatalog ? 'animate-spin' : ''}`} />
                    Refresh Katalog
                </button>
            </div>

            {loadingCatalog && (
                <div className="flex items-center gap-2 text-xs text-slate-300 py-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> Memuat daftar paket dari server CDN...
                </div>
            )}

            {catalogError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{catalogError}</span>
                </div>
            )}

            {downloadingId && progress && (
                <div className="p-3 rounded-xl bg-black/30 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-xs text-white font-semibold">
                        <span>Mengunduh: {progress.currentLabel}</span>
                        <span>
                            {progress.completed}/{progress.total}
                        </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                            className={`h-full transition-all duration-300 ${kind === 'audio' ? 'bg-indigo-400' : 'bg-purple-400'}`}
                            style={{ width: `${Math.round((progress.completed / Math.max(1, progress.total)) * 100)}%` }}
                        />
                    </div>
                </div>
            )}

            {lastResultMsg && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{lastResultMsg}</span>
                </div>
            )}

            {!loadingCatalog && packs.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {packs.map((pack) => {
                        const count = kind === 'audio' ? (pack as AudioPackItem).tracks.length : (pack as ImagePackItem).assets.length;
                        return (
                            <div
                                key={pack.id}
                                className="p-4 rounded-xl bg-[var(--color-bg-primary)]/85 border border-[var(--color-border)] flex flex-col justify-between gap-3"
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <h5 className="font-bold text-sm text-[var(--color-text-primary)]">{pack.title}</h5>
                                        {pack.sizeLabel && (
                                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                                                {pack.sizeLabel}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-[var(--color-text-secondary)] mt-1">{pack.description}</p>
                                    <p className="text-[11px] text-slate-400 mt-1">{count} file aset siap pakai</p>
                                </div>
                                <button
                                    type="button"
                                    disabled={!!downloadingId}
                                    onClick={() =>
                                        kind === 'audio'
                                            ? handleDownloadAudio(pack as AudioPackItem)
                                            : handleDownloadImage(pack as ImagePackItem)
                                    }
                                    className={`w-full py-2 px-3 rounded-xl text-white text-xs font-black transition-all disabled:opacity-50 ${btnClasses}`}
                                >
                                    {downloadingId === pack.id ? 'Sedang Mengunduh...' : 'Unduh & Pasang 1-Klik'}
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default MediaPackCatalogPanel;
