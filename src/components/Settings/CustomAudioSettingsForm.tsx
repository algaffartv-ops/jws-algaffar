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
        <div className="space-y-6 pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-[var(--color-bg-secondary)] p-6 rounded-[2.5rem] border border-[var(--color-border)] shadow-xl">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg shadow-indigo-500/20">
                        <Volume2 className="w-8 h-8 text-white" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-white tracking-tight uppercase">Audio Terpusat</h2>
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest">
                                System Ready • {customFiles.length} Assets
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex p-1.5 bg-[var(--color-bg-primary)] rounded-2xl border border-[var(--color-border)] w-full md:w-auto">
                    {([
                        { id: 'library', label: 'LIBRARY', icon: FileAudio },
                        { id: 'live', label: 'LIVE', icon: Zap },
                        { id: 'schedule', label: 'JADWAL', icon: Calendar },
                    ] as const).map((tab) => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                data-active={active ? 'true' : undefined}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black transition-all duration-300 ${
                                    active
                                        ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] shadow-lg'
                                        : 'text-white/40 hover:text-white/70 hover:bg-white/5'
                                }`}
                            >
                                <Icon className={`w-3.5 h-3.5 ${active ? 'fill-current' : ''}`} />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="min-h-[400px]">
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

            <div className="bg-gradient-to-br from-indigo-500/10 to-purple-600/10 backdrop-blur-3xl border border-white/5 rounded-[2rem] p-10 shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-indigo-500 to-purple-600" />
                <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
                    <div className="w-20 h-20 rounded-[2rem] bg-white/5 flex items-center justify-center text-4xl shadow-inner group-hover:scale-110 transition-transform duration-500">
                        💡
                    </div>
                    <div className="flex-1 space-y-2 text-center md:text-left">
                        <h4 className="text-xl font-black text-white uppercase tracking-tighter">Pusat Bantuan Audio</h4>
                        <p className="text-white/40 text-sm leading-relaxed font-bold">
                            Gunakan panel di atas untuk mengelola ekosistem audio masjid Anda. Tab{' '}
                            <span className="text-indigo-400">LIBRARY</span> untuk manajemen file,{' '}
                            <span className="text-amber-400">JADWAL</span> untuk otomasi rutin, dan{' '}
                            <span className="text-emerald-400">LIVE</span> untuk pengumuman mendadak. Pastikan format file adalah{' '}
                            <b>MP3</b> untuk kompatibilitas terbaik.
                        </p>
                    </div>
                </div>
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
