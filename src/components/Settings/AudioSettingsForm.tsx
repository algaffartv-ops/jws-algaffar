import { useState, useEffect, useRef, memo } from 'react';
import { Volume1, Volume2, Monitor, Smartphone } from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import { resolvePlayableAudioUrl } from '../../utils/audioSource';
import { PrayerId } from '../../types/appState';
import {
    saveFileAsset,
    deleteAsset,
    AssetCategory,
    initializeAssetsDirectory,
    getAssetPath,
    getAudioDuration,
    clearCategoryCache,
} from '../../utils/assetManager';
import { exists } from '@tauri-apps/plugin-fs';
import { useAppState } from '../../contexts/AppStateContext';
import { useToast } from '../../contexts/ToastContext';
import { usePlatform } from '../../hooks/usePlatform';
import { UsbImportModal } from './UsbImportModal';
import { AudioSlotCard } from './Audio/AudioSlotCard';

const PRAYER_OPTIONS: { id: PrayerId | 'jumat'; label: string }[] = [
    { id: 'fajr', label: 'Subuh' },
    { id: 'dhuhr', label: 'Dzuhur' },
    { id: 'asr', label: 'Ashar' },
    { id: 'maghrib', label: 'Maghrib' },
    { id: 'isha', label: 'Isya' },
    { id: 'jumat', label: "Jum'at" },
];

const AUDIO_TYPES: { id: AssetCategory; label: string }[] = [
    { id: 'tartil', label: 'Tartil' },
    { id: 'tarhim', label: 'Tarhim' },
    { id: 'adzan', label: 'Adzan' },
];

const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const AudioSettingsForm = () => {
    const { settings, setSettings } = useAppState();
    const { isAndroid } = usePlatform();
    const { showToast } = useToast();
    const [selectedPrayer, setSelectedPrayer] = useState<PrayerId | 'jumat'>('fajr');
    const [uploading, setUploading] = useState<Record<string, boolean>>({});
    const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
    const [existingFiles, setExistingFiles] = useState<Record<string, boolean>>({});
    const [fileDurations, setFileDurations] = useState<Record<string, string>>({});
    const [playingUrl, setPlayingUrl] = useState<string | null>(null);
    const [usbModalType, setUsbModalType] = useState<AssetCategory | null>(null);
    const browserAudioRef = useRef<HTMLAudioElement | null>(null);

    const audioEngine = settings.audioEngine || 'backend';
    const isBrowserEngine = audioEngine === 'browser';

    const checkFiles = async () => {
        const status: Record<string, boolean> = {};
        const durations: Record<string, string> = {};
        await Promise.all(
            AUDIO_TYPES.map(async (type) => {
                try {
                    const prayerPath = await getAssetPath('audio', type.id, `${selectedPrayer}.mp3`);
                    let isExists = await exists(prayerPath);
                    let resolvedPath = prayerPath;
                    if (!isExists) {
                        const defaultPath = await getAssetPath('audio', type.id, 'default.mp3');
                        if (await exists(defaultPath)) {
                            isExists = true;
                            resolvedPath = defaultPath;
                        }
                    }
                    status[type.id] = isExists;
                    if (isExists) {
                        const sec = await getAudioDuration(resolvedPath);
                        durations[type.id] = formatDuration(sec);
                    }
                } catch {
                    status[type.id] = false;
                }
            })
        );
        setExistingFiles(status);
        setFileDurations(durations);
    };

    useEffect(() => {
        initializeAssetsDirectory().then(() => checkFiles());
        const onPackUpdated = () => {
            clearCategoryCache('audio', 'tartil');
            clearCategoryCache('audio', 'tarhim');
            clearCategoryCache('audio', 'adzan');
            checkFiles();
        };
        window.addEventListener('jws-audio-pack-updated', onPackUpdated);
        return () => {
            window.removeEventListener('jws-audio-pack-updated', onPackUpdated);
            if (playingUrl) {
                invoke('stop_audio').catch(console.error);
                setPlayingUrl(null);
            }
        };
    }, [selectedPrayer]);

    const handleFileUpload = async (type: AssetCategory, file: File) => {
        if (!file) return;

        if (file.size === 0) {
            showToast('File audio kosong atau tidak dapat diakses dari penyimpanan.', 'error');
            return;
        }

        const isAudioMime = file.type.startsWith('audio/') || file.type.includes('audio');
        const hasAudioExt = /\.(mp3|wav|m4a|aac|ogg|flac|wma|opus)$/i.test(file.name);
        const isGenericMime = !file.type || file.type === 'application/octet-stream';

        if (!isAudioMime && !hasAudioExt && !isGenericMime) {
            showToast('Format file tidak valid! Harap pilih file audio (MP3, WAV, M4A, OGG).', 'error');
            return;
        }

        const MAX_SIZE = 100 * 1024 * 1024;
        if (file.size > MAX_SIZE) {
            showToast(`Ukuran file terlalu besar (${formatFileSize(file.size)}). Maksimal 100 MB.`, 'error');
            return;
        }

        setUploading((prev) => ({ ...prev, [type]: true }));
        setUploadProgress((prev) => ({ ...prev, [type]: 5 }));
        try {
            const filename = type === 'custom' ? file.name.replace(/\s+/g, '_') : `${selectedPrayer}.mp3`;
            await saveFileAsset('audio', type, filename, file, (pct) => {
                setUploadProgress((prev) => ({ ...prev, [type]: pct }));
            });
            clearCategoryCache('audio', type);
            showToast(`Berhasil upload audio ${type} (${selectedPrayer})`, 'success');
            await checkFiles();
        } catch (error) {
            showToast(`Terjadi kesalahan saat upload: ${error instanceof Error ? error.message : String(error)}`, 'error');
        } finally {
            setUploading((prev) => ({ ...prev, [type]: false }));
            setUploadProgress((prev) => ({ ...prev, [type]: 0 }));
        }
    };

    const handlePlay = async (type: AssetCategory, customFilename?: string) => {
        const currentKey = customFilename ? `custom-${customFilename}` : `${type}-${selectedPrayer}`;
        const filename = customFilename || `${selectedPrayer}.mp3`;
        const volume = settings.globalVolume || 1.0;

        const releaseBrowserAudio = () => {
            const audio = browserAudioRef.current;
            if (audio) {
                audio.pause();
                const src = audio.src;
                audio.removeAttribute('src');
                audio.load();
                if (src?.startsWith('blob:')) URL.revokeObjectURL(src);
            }
            browserAudioRef.current = null;
        };

        if (playingUrl === currentKey) {
            setPlayingUrl(null);
            if (isBrowserEngine) releaseBrowserAudio();
            else await invoke('stop_audio');
            return;
        }

        if (isBrowserEngine) releaseBrowserAudio();
        else await invoke('stop_audio').catch(() => {});

        try {
            let path = await getAssetPath('audio', type, filename);
            if (!customFilename && !(await exists(path))) {
                const defaultPath = await getAssetPath('audio', type, 'default.mp3');
                if (await exists(defaultPath)) {
                    path = defaultPath;
                }
            }
            if (isBrowserEngine) {
                const { url } = await resolvePlayableAudioUrl(path);
                const audio = new Audio(url);
                audio.volume = Math.min(Math.max(volume, 0), 1);
                audio.onended = () => setPlayingUrl(null);
                audio.onerror = () => {
                    showToast('Gagal memutar via browser engine', 'error');
                    setPlayingUrl(null);
                };
                await audio.play();
                browserAudioRef.current = audio;
            } else {
                await invoke('play_audio', { path, volume });
            }
            setPlayingUrl(currentKey);
        } catch (err) {
            showToast(`Gagal memutar: ${err}`, 'error');
            setPlayingUrl(null);
        }
    };

    const handleDelete = async (type: AssetCategory, customFilename?: string) => {
        if (!confirm(`Hapus file audio ${type}?`)) return;
        const filename = customFilename || `${selectedPrayer}.mp3`;
        const success = await deleteAsset('audio', type, filename);
        if (success) {
            showToast(`Berhasil menghapus audio ${type}`, 'success');
            await checkFiles();
            if (playingUrl) {
                setPlayingUrl(null);
                invoke('stop_audio');
            }
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4 mb-6">
                <span className="text-xl">🔊</span>
                <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Pengaturan Audio Sholat</h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                {/* Volume Slider */}
                <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-xl p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-[var(--color-accent)]/20 rounded-lg">
                                <Volume2 className="w-5 h-5 text-[var(--color-accent)]" />
                            </div>
                            <div>
                                <h4 className="font-bold text-[var(--color-text-primary)]">Volume Global</h4>
                                <p className="text-xs text-[var(--color-text-secondary)]">Volume untuk Tartil, Tarhim, dan Adzan</p>
                            </div>
                        </div>
                        <span className="text-2xl font-mono font-bold text-[var(--color-accent)]">
                            {Math.round((settings.globalVolume || 1.0) * 100)}%
                        </span>
                    </div>
                    <div className="flex items-center gap-4">
                        <Volume1 className="w-5 h-5 text-[var(--color-text-secondary)]" />
                        <input
                            type="range"
                            min="0"
                            max="2"
                            step="0.05"
                            value={settings.globalVolume || 1.0}
                            onChange={(e) => setSettings({ ...settings, globalVolume: parseFloat(e.target.value) })}
                            className="flex-1 h-2 bg-[var(--color-bg-primary)] rounded-lg appearance-none cursor-pointer accent-[var(--color-accent)]"
                        />
                        <Volume2 className="w-5 h-5 text-[var(--color-text-secondary)]" />
                    </div>
                </div>

                {/* Engine Toggle */}
                <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-[var(--color-accent)]/20 rounded-lg">
                            {isBrowserEngine ? (
                                <Smartphone className="w-5 h-5 text-emerald-400" />
                            ) : (
                                <Monitor className="w-5 h-5 text-[var(--color-accent)]" />
                            )}
                        </div>
                        <div>
                            <h4 className="font-bold text-[var(--color-text-primary)]">Engine Audio</h4>
                            <p className="text-xs text-[var(--color-text-secondary)]">Pilih sesuai platform perangkat</p>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={() => setSettings({ ...settings, audioEngine: 'backend' })}
                            className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all relative ${
                                !isBrowserEngine
                                    ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/10 text-[var(--color-accent)]'
                                    : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40'
                            }`}
                        >
                            <Monitor className="w-6 h-6" />
                            <div className="text-center">
                                <p className="text-xs font-black uppercase tracking-wide">Desktop</p>
                                <p className="text-[10px] opacity-70 mt-0.5">Rust / rodio</p>
                                <p className="text-[10px] opacity-60 mt-1">Linux / Windows / PC</p>
                            </div>
                            <div className="flex flex-col items-center gap-1 mt-1">
                                {!isBrowserEngine && (
                                    <span className="text-[9px] font-bold bg-[var(--color-accent)] text-[var(--color-bg-secondary)] px-2 py-0.5 rounded-full uppercase">
                                        Aktif
                                    </span>
                                )}
                                {!isAndroid && (
                                    <span className="text-[8px] font-semibold text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded">
                                        Rekomendasi OS
                                    </span>
                                )}
                            </div>
                        </button>
                        <button
                            type="button"
                            onClick={() => setSettings({ ...settings, audioEngine: 'browser' })}
                            className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all relative ${
                                isBrowserEngine
                                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                                    : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-emerald-500/40'
                            }`}
                        >
                            <Smartphone className="w-6 h-6" />
                            <div className="text-center">
                                <p className="text-xs font-black uppercase tracking-wide">Android</p>
                                <p className="text-[10px] opacity-70 mt-0.5">HTML5 / WebView</p>
                                <p className="text-[10px] opacity-60 mt-1">TV Box / Android TV</p>
                            </div>
                            <div className="flex flex-col items-center gap-1 mt-1">
                                {isBrowserEngine && (
                                    <span className="text-[9px] font-bold bg-emerald-500 text-white px-2 py-0.5 rounded-full uppercase">
                                        Aktif
                                    </span>
                                )}
                                {isAndroid && (
                                    <span className="text-[8px] font-semibold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                                        Rekomendasi TV
                                    </span>
                                )}
                            </div>
                        </button>
                    </div>
                </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-8">
                {PRAYER_OPTIONS.map((option) => (
                    <button
                        key={option.id}
                        type="button"
                        onClick={() => setSelectedPrayer(option.id)}
                        className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${
                            selectedPrayer === option.id
                                ? 'bg-[var(--color-accent)] text-[var(--color-bg-secondary)] shadow-lg scale-105'
                                : 'bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-secondary)]/80'
                        }`}
                    >
                        {option.label}
                    </button>
                ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {AUDIO_TYPES.map((type) => (
                    <AudioSlotCard
                        key={type.id}
                        typeId={type.id}
                        label={type.label}
                        selectedPrayer={selectedPrayer}
                        isAndroid={isAndroid}
                        exists={Boolean(existingFiles[type.id])}
                        duration={fileDurations[type.id]}
                        uploading={Boolean(uploading[type.id])}
                        uploadProgress={uploadProgress[type.id] || 0}
                        isPlaying={playingUrl === `${type.id}-${selectedPrayer}`}
                        onUploadFile={(file) => handleFileUpload(type.id, file)}
                        onPlay={() => handlePlay(type.id)}
                        onOpenUsb={() => setUsbModalType(type.id)}
                        onDelete={() => handleDelete(type.id)}
                    />
                ))}
            </div>

            <UsbImportModal
                isOpen={usbModalType !== null}
                onClose={() => setUsbModalType(null)}
                targetCategory={usbModalType || 'tartil'}
                targetPrayer={selectedPrayer}
                onSuccess={checkFiles}
            />
        </div>
    );
};

export default memo(AudioSettingsForm);
