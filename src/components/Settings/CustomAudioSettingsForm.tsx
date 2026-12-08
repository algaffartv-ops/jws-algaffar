import { useState, useEffect, useMemo, useRef } from 'react';
import { Volume2, Zap, FileAudio, Calendar } from 'lucide-react';
import { useSettings } from '../../contexts/AppStateContext';
import { useToast } from '../../contexts/ToastContext';
import {
    listAssets,
    saveFileAsset,
    deleteAsset,
    getAssetPath,
    getAudioDuration,
    initializeAssetsDirectory,
    clearCategoryCache,
} from '../../utils/assetManager';
import { invoke } from '@tauri-apps/api/core';
import { resolvePlayableAudioUrl } from '../../utils/audioSource';
import { UsbImportModal } from './UsbImportModal';
import { formatAudioTime } from './Audio/LiveProgressMonitor';
import { CustomAudioLibraryTab, CustomAudioFileItem } from './Audio/CustomAudioLibraryTab';
import { CustomAudioLiveTab } from './Audio/CustomAudioLiveTab';
import { CustomAudioScheduleTab } from './Audio/CustomAudioScheduleTab';

const CustomAudioSettingsForm = () => {
    const { settings, setSettings } = useSettings();
    const { showToast } = useToast();

    const [customFiles, setCustomFiles] = useState<CustomAudioFileItem[]>([]);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [playingFile, setPlayingFile] = useState<string | null>(null);
    const [testAudio, setTestAudio] = useState<HTMLAudioElement | null>(null);
    const testAudioRef = useRef<HTMLAudioElement | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [isUsbModalOpen, setIsUsbModalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<'live' | 'schedule' | 'library'>('library');

    const cleanupTestAudio = () => {
        const audio = testAudioRef.current || testAudio;
        if (audio) {
            audio.pause();
            const currentSrc = audio.src;
            audio.removeAttribute('src');
            audio.load();
            if (currentSrc?.startsWith('blob:')) {
                URL.revokeObjectURL(currentSrc);
            }
        }
        testAudioRef.current = null;
        setTestAudio(null);
    };

    const refreshFileList = async () => {
        try {
            const files = await listAssets('audio', 'custom');
            const audioFiles = files.filter(
                (name) => !name.startsWith('.') && /\.(mp3|wav|m4a|aac|ogg|flac|wma|opus)$/i.test(name)
            );
            const customList = await Promise.all(
                audioFiles.map(async (name) => {
                    try {
                        const path = await getAssetPath('audio', 'custom', name);
                        const sec = await getAudioDuration(path);
                        return { name, duration: formatAudioTime(sec), seconds: sec };
                    } catch {
                        return { name, duration: '0:00', seconds: 0 };
                    }
                })
            );
            setCustomFiles(customList);
        } catch (e) {
            console.error('Error fetching custom files:', e);
        }
    };

    useEffect(() => {
        initializeAssetsDirectory().then(() => refreshFileList());
        return () => {
            cleanupTestAudio();
        };
    }, []);

    const filteredFiles = useMemo(
        () => customFiles.filter((f) => f.name.toLowerCase().includes(searchQuery.toLowerCase())),
        [customFiles, searchQuery]
    );

    const handleFilesUpload = async (files: File[]) => {
        if (files.length === 0) return;

        const MAX_SIZE = 100 * 1024 * 1024;
        setUploading(true);
        setUploadProgress(5);

        let successCount = 0;
        let failCount = 0;

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            try {
                if (file.size === 0) {
                    failCount++;
                    continue;
                }

                const isAudioMime = file.type.startsWith('audio/') || file.type.includes('audio');
                const hasAudioExt = /\.(mp3|wav|m4a|aac|ogg|flac|wma|opus)$/i.test(file.name);
                const isGenericMime = !file.type || file.type === 'application/octet-stream';

                if ((!isAudioMime && !hasAudioExt && !isGenericMime) || file.size > MAX_SIZE) {
                    failCount++;
                    continue;
                }

                const rawName = decodeURIComponent(file.name);
                const baseName = rawName.split('/').pop()?.split('\\').pop() || rawName;
                const extMatch = baseName.match(/\.([a-zA-Z0-9]+)$/);
                const ext = extMatch ? extMatch[1].toLowerCase() : 'mp3';
                const nameWithoutExt = baseName.replace(/\.[a-zA-Z0-9]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
                const cleanFilename = `${nameWithoutExt || 'audio'}.${ext}`;

                await saveFileAsset('audio', 'custom', cleanFilename, file, (pct) => {
                    const overall = Math.round(((i + pct / 100) / files.length) * 100);
                    setUploadProgress(Math.max(5, overall));
                });
                successCount++;
            } catch (err) {
                console.error(`Error uploading ${file.name}:`, err);
                failCount++;
            }
            setUploadProgress(Math.round(((i + 1) / files.length) * 100));
        }

        if (successCount > 0) {
            clearCategoryCache('audio', 'custom');
            showToast(`Berhasil mengunggah ${successCount} file audio ke memori internal`, 'success');
            await refreshFileList();
        }
        if (failCount > 0) {
            showToast(`${failCount} file gagal diunggah (periksa format / ukuran)`, 'error');
        }

        setUploading(false);
        setUploadProgress(0);
    };

    const handleDeleteFile = async (name: string) => {
        if (!confirm(`Hapus file audio "${name}"?`)) return;

        const success = await deleteAsset('audio', 'custom', name);
        if (success) {
            showToast(`File "${name}" berhasil dihapus`, 'success');
            await refreshFileList();
            if (playingFile === name) {
                cleanupTestAudio();
                setPlayingFile(null);
                if (settings.audioEngine === 'backend') invoke('stop_audio');
            }
        }
    };

    const handleTestPlay = async (name: string) => {
        const engine = settings.audioEngine || 'backend';
        const volume = settings.globalVolume || 1.0;

        if (playingFile === name) {
            setPlayingFile(null);
            cleanupTestAudio();
            if (engine === 'backend') await invoke('stop_audio');
            return;
        }

        cleanupTestAudio();
        if (engine === 'backend') await invoke('stop_audio');

        try {
            const path = await getAssetPath('audio', 'custom', name);
            if (engine === 'browser') {
                const { url } = await resolvePlayableAudioUrl(path);
                const audio = new Audio(url);
                audio.volume = Math.max(0, Math.min(1.0, volume));
                audio.onended = () => {
                    setPlayingFile(null);
                    cleanupTestAudio();
                };
                await audio.play();
                testAudioRef.current = audio;
                setTestAudio(audio);
                setPlayingFile(name);
            } else {
                await invoke('play_audio', { path, volume });
                setPlayingFile(name);
            }
        } catch (err) {
            showToast(`Gagal memutar: ${err}`, 'error');
        }
    };

    const toggleLive = async () => {
        const isCurrentlyLive = settings.customAudio?.live?.enabled;
        const newLiveState = !isCurrentlyLive;

        setSettings({
            ...settings,
            customAudio: {
                ...settings.customAudio,
                live: {
                    ...settings.customAudio.live,
                    enabled: newLiveState,
                    startTime: newLiveState ? Date.now() : undefined,
                },
            },
        });

        const engine = settings.audioEngine || 'backend';
        const filename = settings.customAudio?.live?.selectedFile;

        if (newLiveState && filename) {
            cleanupTestAudio();
            setPlayingFile(null);
            showToast(`Siaran Langsung Dimulai: ${filename.replace(/_/g, ' ')}`, 'success');
        } else if (engine === 'backend') {
            await invoke('stop_audio').catch(() => {});
        } else {
            cleanupTestAudio();
        }
    };

    const addSchedule = () => {
        const newSchedules = [...(settings.customAudio?.schedules || [])];
        newSchedules.push({
            id: `sd-${Date.now()}`,
            enabled: true,
            type: 'weekly',
            hour: 12,
            minute: 0,
            days: [1, 2, 3, 4, 5],
            selectedFile: customFiles[0]?.name || '',
            duration: 5,
        });
        setSettings({ ...settings, customAudio: { ...settings.customAudio, schedules: newSchedules } });
    };

    return (
        <div className="space-y-6 pb-8">
            {/* Header Card (mengikuti standar Audio Sholat) */}
            <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-[var(--color-accent)]/20 rounded-lg">
                        <Volume2 className="w-5 h-5 text-[var(--color-accent)]" />
                    </div>
                    <div>
                        <h3 className="font-bold text-[var(--color-text-primary)]">Audio Kustom &amp; Pengumuman</h3>
                        <p className="text-xs text-[var(--color-text-secondary)]">
                            {customFiles.length} file MP3 tersedia di perpustakaan audio
                        </p>
                    </div>
                </div>

                {/* Pill Tabs (mengikuti gaya tab sholat standar) */}
                <div className="flex flex-wrap gap-2">
                    {([
                        { id: 'library', label: 'Library Audio', icon: FileAudio },
                        { id: 'live', label: 'Siaran Langsung', icon: Zap },
                        { id: 'schedule', label: 'Jadwal Rutin', icon: Calendar },
                    ] as const).map((tab) => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                data-active={active ? 'true' : undefined}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm font-bold transition-all ${
                                    active
                                        ? 'bg-[var(--color-accent)] text-[var(--color-bg-secondary)] shadow-md'
                                        : 'bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:border-[var(--color-accent)]/40'
                                }`}
                            >
                                <Icon className="w-4 h-4" />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div>
                {activeTab === 'library' && (
                    <CustomAudioLibraryTab
                        totalFilesCount={customFiles.length}
                        filteredFiles={filteredFiles}
                        searchQuery={searchQuery}
                        onSearchChange={setSearchQuery}
                        uploading={uploading}
                        uploadProgress={uploadProgress}
                        playingFile={playingFile}
                        onRefresh={refreshFileList}
                        onOpenUsb={() => setIsUsbModalOpen(true)}
                        onUploadFiles={handleFilesUpload}
                        onTestPlay={handleTestPlay}
                        onDeleteFile={handleDeleteFile}
                    />
                )}

                {activeTab === 'live' && (
                    <CustomAudioLiveTab
                        live={settings.customAudio?.live}
                        customFiles={customFiles}
                        onToggleLive={toggleLive}
                        onUpdateLive={(patch) =>
                            setSettings({
                                ...settings,
                                customAudio: {
                                    ...settings.customAudio,
                                    live: { ...settings.customAudio.live, ...patch },
                                },
                            })
                        }
                    />
                )}

                {activeTab === 'schedule' && (
                    <CustomAudioScheduleTab
                        schedules={settings.customAudio?.schedules || []}
                        customFiles={customFiles}
                        onAddSchedule={addSchedule}
                        onUpdateSchedule={(idx, patch) => {
                            const newSchedules = [...settings.customAudio.schedules];
                            newSchedules[idx] = { ...newSchedules[idx], ...patch };
                            setSettings({
                                ...settings,
                                customAudio: { ...settings.customAudio, schedules: newSchedules },
                            });
                        }}
                        onDeleteSchedule={(id) => {
                            if (!confirm('Hapus jadwal ini?')) return;
                            const newSchedules = settings.customAudio.schedules.filter((s) => s.id !== id);
                            setSettings({
                                ...settings,
                                customAudio: { ...settings.customAudio, schedules: newSchedules },
                            });
                        }}
                    />
                )}
            </div>

            <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-xl p-4 text-xs text-[var(--color-text-secondary)] leading-relaxed">
                <strong className="text-[var(--color-text-primary)]">Tips:</strong> Gunakan tab{' '}
                <strong className="text-[var(--color-accent)]">Library Audio</strong> untuk mengelola file MP3,{' '}
                <strong className="text-[var(--color-accent)]">Siaran Langsung</strong> untuk pengumuman mendadak, dan{' '}
                <strong className="text-[var(--color-accent)]">Jadwal Rutin</strong> untuk pemutaran otomatis harian/mingguan.
            </div>

            <UsbImportModal
                isOpen={isUsbModalOpen}
                onClose={() => setIsUsbModalOpen(false)}
                targetCategory="custom"
                onSuccess={refreshFileList}
            />
        </div>
    );
};

export default CustomAudioSettingsForm;
