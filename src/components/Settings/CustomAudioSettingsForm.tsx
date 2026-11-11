import { useState, useEffect, useMemo, useRef } from 'react';
import { 
    Volume2, Clock, Plus, Trash2, Zap, Upload, FileAudio, 
    Play, Square, RefreshCw, Calendar, Search, Info, ChevronDown, Usb
} from 'lucide-react';
import { useSettings } from '../../contexts/AppStateContext';
import { useToast } from '../../contexts/ToastContext';
import { 
    listAssets, saveFileAsset, deleteAsset, getAssetPath, 
    getAudioDuration, initializeAssetsDirectory, clearCategoryCache 
} from '../../utils/assetManager';
import { invoke } from '@tauri-apps/api/core';
import { resolvePlayableAudioUrl } from '../../utils/audioSource';
import { UsbImportModal } from './UsbImportModal';

// Helper to format duration
const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

// Live Progress Monitor Component
const LiveProgressMonitor = ({ startTime, durationMinutes }: { startTime: number; durationMinutes: number }) => {
    const [elapsed, setElapsed] = useState(0);

    useEffect(() => {
        const update = () => {
            const now = Date.now();
            const diff = Math.max(0, Math.floor((now - startTime) / 1000));
            setElapsed(diff);
        };

        update();
        const interval = setInterval(update, 1000);
        return () => clearInterval(interval);
    }, [startTime]);

    const totalSeconds = durationMinutes * 60;
    const progress = Math.min(100, (elapsed / totalSeconds) * 100);

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] font-black text-emerald-500 uppercase tracking-tighter">Live Session Progress</span>
                </div>
                <div className="text-[10px] font-mono font-bold text-[var(--color-text-secondary)]">
                    {formatTime(elapsed)} / {formatTime(totalSeconds)}
                </div>
            </div>
            
            <div className="h-2 w-full bg-[var(--color-bg-secondary)] rounded-full overflow-hidden border border-[var(--color-border)]">
                <div 
                    className="h-full bg-emerald-500 transition-all duration-1000 ease-linear shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                    style={{ width: `${progress}%` }}
                />
            </div>
            
            <div className="flex justify-between text-[8px] font-bold text-[var(--color-text-secondary)] opacity-50">
                <span>START</span>
                <span>{progress.toFixed(1)}% COMPLETE</span>
                <span>END</span>
            </div>
        </div>
    );
};

const CustomAudioSettingsForm = () => {
    const { settings, setSettings } = useSettings();
    const { showToast } = useToast();
    
    // File Management State
    const [customFiles, setCustomFiles] = useState<{ name: string; duration: string; seconds: number }[]>([]);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [playingFile, setPlayingFile] = useState<string | null>(null);
    const [testAudio, setTestAudio] = useState<HTMLAudioElement | null>(null);
    const testAudioRef = useRef<HTMLAudioElement | null>(null);
    const uploadInputRef = useRef<HTMLInputElement | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [isUsbModalOpen, setIsUsbModalOpen] = useState(false);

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

    // Initial Load
    useEffect(() => {
        initializeAssetsDirectory().then(() => refreshFileList());
        
        return () => {
            cleanupTestAudio();
        };
    }, []);

    const refreshFileList = async () => {
        try {
            const files = await listAssets('audio', 'custom');
            const audioFiles = files.filter(name => !name.startsWith('.') && /\.(mp3|wav|m4a|aac|ogg|flac|wma|opus)$/i.test(name));
            const customList = await Promise.all(audioFiles.map(async (name) => {
                try {
                    const path = await getAssetPath('audio', 'custom', name);
                    const sec = await getAudioDuration(path);
                    return { name, duration: formatTime(sec), seconds: sec };
                } catch {
                    return { name, duration: '0:00', seconds: 0 };
                }
            }));
            setCustomFiles(customList);
        } catch (e) {
            console.error("Error fetching custom files:", e);
        }
    };

    const filteredFiles = useMemo(() => 
        customFiles.filter((f: any) => 
            f.name.toLowerCase().includes(searchQuery.toLowerCase())
        ), [customFiles, searchQuery]
    );

    const handleFilesUpload = async (fileList: FileList | File[]) => {
        const files = Array.from(fileList);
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

                if (!isAudioMime && !hasAudioExt && !isGenericMime) {
                    failCount++;
                    continue;
                }

                if (file.size > MAX_SIZE) {
                    failCount++;
                    continue;
                }

                // Sanitize filename to avoid path / URI issues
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

        // Stop current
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

    // Live Controls
    const toggleLive = async () => {
        const isCurrentlyLive = settings.customAudio?.live?.enabled;
        const newLiveState = !isCurrentlyLive;
        
        // Update State
        setSettings({
            ...settings,
            customAudio: {
                ...settings.customAudio,
                live: { 
                    ...settings.customAudio.live, 
                    enabled: newLiveState,
                    startTime: newLiveState ? Date.now() : undefined
                }
            }
        });

        // Audio Execution
        // CATATAN: Pemutaran Live ditangani SATU pintu oleh AudioPlayer (watcher
        // settings.customAudio.live -> playCustomAudio). Sebelumnya form ini juga memutar
        // audio sendiri sehingga terjadi suara dobel (browser) / restart (backend).
        const engine = settings.audioEngine || 'backend';
        const filename = settings.customAudio?.live?.selectedFile;

        if (newLiveState && filename) {
            cleanupTestAudio();
            setPlayingFile(null);
            showToast(`Siaran Langsung Dimulai: ${filename.replace(/_/g, ' ')}`, 'success');
        } else {
            // Stopping Live
            if (engine === 'backend') {
                await invoke('stop_audio').catch(() => {});
            } else {
                cleanupTestAudio();
            }
        }
    };

    // Schedule Controls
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
            duration: 5
        });
        setSettings({ ...settings, customAudio: { ...settings.customAudio, schedules: newSchedules } });
    };

    // Tab State
    const [activeTab, setActiveTab] = useState<'live' | 'schedule' | 'library'>('library');

    // Helper to calculate next run (very simplified for UI)
    const getNextRunText = (item: any) => {
        if (!item.enabled) return 'Nonaktif';
        if (item.type === 'once') return `Sekali: ${item.date || 'Belum diatur'}`;
        
        const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const activeDays = item.days.length === 7 
            ? 'Setiap Hari' 
            : item.days.length === 0 
                ? 'Belum diatur'
                : item.days.map((d: number) => days[d]).join(', ');
        return activeDays;
    };

    return (
        <div className="space-y-6 pb-20">
            {/* Header - More Compact & Premium */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-[var(--color-bg-secondary)] p-6 rounded-[2.5rem] border border-[var(--color-border)] shadow-xl">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg shadow-indigo-500/20">
                        <Volume2 className="w-8 h-8 text-white" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-white tracking-tight uppercase">Audio Terpusat</h2>
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest">System Ready • {customFiles.length} Assets</p>
                        </div>
                    </div>
                </div>

                {/* Modern Segmented Control for Tabs */}
                <div className="flex p-1.5 bg-[var(--color-bg-primary)] rounded-2xl border border-[var(--color-border)] w-full md:w-auto">
                    {[
                        { id: 'library', label: 'LIBRARY', icon: FileAudio },
                        { id: 'live', label: 'LIVE', icon: Zap },
                        { id: 'schedule', label: 'JADWAL', icon: Calendar },
                    ].map((tab) => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id as any)}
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
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
                        {/* 2. Library Card */}
                        <div className="bg-[var(--color-bg-secondary)] rounded-[2.5rem] p-8 border border-[var(--color-border)] shadow-2xl h-full">
                            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-8 mb-10">
                                <div className="flex items-center gap-5">
                                    <div className="p-4 bg-indigo-500/20 rounded-[1.5rem] border border-indigo-500/10">
                                        <FileAudio className="w-8 h-8 text-indigo-400" />
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-black text-white tracking-tighter uppercase">Perpustakaan Audio</h3>
                                        <p className="text-white/30 text-xs font-bold uppercase tracking-widest">Manajemen aset MP3 pusat ({customFiles.length} file)</p>
                                    </div>
                                </div>
                                
                                <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4 w-full xl:w-auto">
                                    <div className="relative flex-grow min-w-[300px]">
                                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                                        <input 
                                            type="text"
                                            placeholder="CARI FILE..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className="w-full bg-white/5 border border-white/5 rounded-2xl pl-12 pr-4 py-4 text-xs font-black text-white outline-none focus:border-indigo-500/50 transition-all uppercase tracking-widest"
                                        />
                                    </div>
                                    <button
                                        onClick={refreshFileList}
                                        className="p-4 bg-white/5 border border-white/5 hover:bg-white/10 text-white/60 hover:text-white rounded-2xl transition-all active:scale-95"
                                        title="Refresh Library"
                                    >
                                        <RefreshCw className="w-5 h-5" />
                                    </button>
                                    
                                    <button
                                        type="button"
                                        onClick={() => setIsUsbModalOpen(true)}
                                        disabled={uploading}
                                        className="flex items-center gap-3 px-6 py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-2xl transition-all shadow-xl shadow-emerald-600/20 active:scale-95 translate-y-0 hover:-translate-y-1 cursor-pointer focus:ring-2 focus:ring-emerald-400 shrink-0"
                                        title="Pindai dan salin file audio dari Memori Internal TV atau Flashdisk USB"
                                    >
                                        <Usb className="w-5 h-5" />
                                        PINDAI MEMORI TV / USB
                                    </button>

                                    <div className="relative group/upload h-full">
                                        <input
                                            ref={uploadInputRef}
                                            type="file"
                                            multiple
                                            className="hidden"
                                            onChange={async (e) => {
                                                const files = e.target.files ? Array.from(e.target.files) : [];
                                                try {
                                                    if (files.length > 0) {
                                                        await handleFilesUpload(files);
                                                    }
                                                } finally {
                                                    e.target.value = '';
                                                }
                                            }}
                                            disabled={uploading}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => uploadInputRef.current?.click()}
                                            disabled={uploading}
                                            className="flex items-center gap-4 px-8 py-4 bg-gradient-to-r from-indigo-500 to-blue-600 text-white font-black text-xs rounded-2xl transition-all shadow-xl shadow-indigo-500/20 active:scale-95 translate-y-0 hover:-translate-y-1 cursor-pointer focus:ring-2 focus:ring-indigo-400 shrink-0"
                                        >
                                            {uploading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                                            FILE MANAGER
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {uploading && (
                                <div className="mb-10 p-8 bg-black/20 rounded-[2rem] border border-white/5 shadow-inner">
                                    <div className="flex justify-between text-[10px] font-black text-indigo-400 mb-3 uppercase italic tracking-widest">
                                        <span>PROSES TRANSFER ASSET...</span>
                                        <span>{uploadProgress}%</span>
                                    </div>
                                    <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden p-0.5 border border-white/5">
                                        <div className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 transition-all duration-300 rounded-full shadow-[0_0_15px_rgba(99,102,241,0.5)]" style={{ width: `${uploadProgress}%` }} />
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-6 pr-2">
                                {filteredFiles.length > 0 ? (
                                    filteredFiles.map((file) => (
                                        <div key={file.name} className="group/item bg-[var(--color-bg-primary)] border border-white/5 hover:border-indigo-500/40 rounded-[2rem] p-6 flex flex-col gap-6 transition-all duration-500 hover:shadow-3xl hover:shadow-indigo-500/5 hover:-translate-y-1">
                                            <div className="flex justify-between items-start gap-4">
                                                <div className="w-14 h-14 bg-indigo-500/10 rounded-2xl flex items-center justify-center shrink-0 group-hover/item:scale-110 transition-transform">
                                                    <Volume2 className="w-6 h-6 text-indigo-400" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-black text-sm text-white truncate uppercase tracking-tighter" title={file.name}>
                                                        {file.name.replace(/_/g, ' ')}
                                                    </p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <div className="w-1.5 h-1.5 rounded-full bg-indigo-500/50" />
                                                        <p className="text-[10px] font-bold text-white/20 font-mono tracking-widest uppercase"> {file.duration}</p>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => handleDeleteFile(file.name)}
                                                    className="p-3 rounded-2xl bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white transition-all opacity-100 xl:opacity-0 xl:group-hover/item:opacity-100"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                            <div className="flex gap-3">
                                                <button
                                                    onClick={() => handleTestPlay(file.name)}
                                                    className={`flex-1 py-4 rounded-xl flex items-center justify-center gap-3 text-[10px] font-black tracking-[0.1em] transition-all duration-500 ${playingFile === file.name
                                                        ? 'bg-rose-500 text-white shadow-xl shadow-rose-500/40'
                                                        : 'bg-white/5 text-white/40 hover:text-white hover:bg-indigo-500/30'
                                                        }`}
                                                >
                                                    {playingFile === file.name ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                                                    {playingFile === file.name ? 'STOP PREVIEW' : 'PRATINJAU AUDIO'}
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="col-span-full py-32 text-center bg-white/5 rounded-[3rem] border border-dashed border-white/10">
                                        <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-8">
                                            <FileAudio className="w-12 h-12 text-white/10" />
                                        </div>
                                        <h4 className="text-2xl font-black text-white uppercase tracking-tighter">Library Masih Kosong</h4>
                                        <p className="text-white/20 text-xs mt-2 uppercase tracking-widest">Silahkan unggah koleksi audio masjid Anda</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
                {activeTab === 'live' && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        {/* 1. Live Control Card */}
                        <div className="bg-[var(--color-bg-secondary)] rounded-[2.5rem] p-8 border border-[var(--color-border)] shadow-2xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-[80px] pointer-events-none" />
                            
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-10 relative z-10">
                                <div className="flex items-center gap-6">
                                    <div className={`w-20 h-20 rounded-[2rem] flex items-center justify-center transition-all duration-700 ${settings.customAudio?.live?.enabled ? 'bg-emerald-500 shadow-[0_0_40px_rgba(16,185,129,0.4)]' : 'bg-white/5 border border-white/10'}`}>
                                        <Zap className={`w-10 h-10 ${settings.customAudio?.live?.enabled ? 'text-white animate-pulse' : 'text-white/10'}`} />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-3 mb-1">
                                            <h3 className="text-3xl font-black text-white tracking-tighter uppercase">Siaran Langsung</h3>
                                            {settings.customAudio?.live?.enabled && (
                                                <span className="px-3 py-1 bg-rose-500 text-white text-[10px] font-black rounded-full animate-pulse shadow-lg shadow-rose-500/30">ON AIR</span>
                                            )}
                                        </div>
                                        <p className="text-white/30 text-xs font-bold uppercase tracking-widest">Trigger audio instan ke seluruh sistem</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4">
                                    {settings.customAudio?.live?.enabled ? (
                                        <button
                                            onClick={toggleLive}
                                            className="group flex items-center gap-4 px-12 py-5 bg-rose-500 hover:bg-rose-600 text-white rounded-2xl font-black text-sm transition-all shadow-2xl shadow-rose-500/40 active:scale-95 translate-y-0 hover:-translate-y-1"
                                        >
                                            <Square className="w-5 h-5 fill-current" />
                                            HENTIKAN SIARAN
                                        </button>
                                    ) : (
                                        <button
                                            disabled={!settings.customAudio?.live?.selectedFile}
                                            onClick={toggleLive}
                                            className="flex items-center gap-4 px-12 py-5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-20 disabled:grayscale disabled:cursor-not-allowed text-white rounded-2xl font-black text-sm transition-all shadow-2xl shadow-emerald-500/40 active:scale-95 translate-y-0 hover:-translate-y-1"
                                        >
                                            <Play className="w-5 h-5 fill-current" />
                                            MULAI SEKARANG
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Progress Monitor Area */}
                            {settings.customAudio?.live?.enabled && settings.customAudio?.live?.startTime && (
                                <div className="mt-12 p-8 bg-black/20 rounded-[2rem] border border-white/5 backdrop-blur-md shadow-inner">
                                    <LiveProgressMonitor 
                                        startTime={settings.customAudio.live.startTime} 
                                        durationMinutes={settings.customAudio.live.duration} 
                                    />
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12 bg-white/5 p-8 rounded-[2rem] border border-white/5">
                                <div className="space-y-4">
                                    <label className="text-[10px] font-black text-[var(--color-accent)] uppercase tracking-[0.3em] ml-2">Konfigurasi Audio</label>
                                    <div className="relative group/sel">
                                        <select
                                            value={settings.customAudio?.live?.selectedFile || ''}
                                            onChange={(e) => setSettings({
                                                ...settings,
                                                customAudio: {
                                                    ...settings.customAudio,
                                                    live: { ...settings.customAudio.live, selectedFile: e.target.value }
                                                }
                                            })}
                                            className="w-full appearance-none bg-[var(--color-bg-primary)] border border-white/10 rounded-2xl px-6 py-5 outline-none text-white focus:ring-2 focus:ring-emerald-500/30 transition-all font-black text-sm shadow-xl cursor-pointer"
                                        >
                                            <option value="">-- PILIH FILE MP3 --</option>
                                            {customFiles.map(f => (
                                                <option key={f.name} value={f.name}>{f.name.replace(/_/g, ' ').toUpperCase()}</option>
                                            ))}
                                        </select>
                                        <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none text-white/20 group-hover/sel:text-emerald-500 transition-colors">
                                            <ChevronDown className="w-5 h-5" />
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 mt-2 px-2">
                                        <Info className="w-3 h-3 text-emerald-500/50" />
                                        <p className="text-[9px] text-white/40 font-bold uppercase tracking-widest">Pilih file audio dari tab Library untuk memutar</p>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <label className="text-[10px] font-black text-[var(--color-accent)] uppercase tracking-[0.3em] ml-2">Durasi Maksimal</label>
                                    <div className="relative group/in">
                                        <input
                                            type="number"
                                            min={1}
                                            max={120}
                                            value={settings.customAudio?.live?.duration || 5}
                                            onChange={(e) => setSettings({
                                                ...settings,
                                                customAudio: {
                                                    ...settings.customAudio,
                                                    live: { ...settings.customAudio.live, duration: parseInt(e.target.value) || 1 }
                                                }
                                            })}
                                            className="w-full bg-[var(--color-bg-primary)] border border-white/10 rounded-2xl px-6 py-5 pr-20 outline-none text-white font-mono font-black focus:ring-2 focus:ring-[var(--color-accent)] text-lg transition-all shadow-xl"
                                        />
                                        <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[10px] font-black text-white/20 uppercase tracking-widest group-hover/in:text-[var(--color-accent)] transition-colors">Menit</span>
                                    </div>
                                    <p className="text-[10px] text-white/20 font-bold ml-2 italic">* Sistem akan berhenti otomatis setelah durasi habis</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                {activeTab === 'schedule' && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        {/* 3. Schedules Card */}
                        <div className="bg-[var(--color-bg-secondary)] rounded-[2.5rem] p-8 border border-[var(--color-border)] shadow-2xl">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
                                <div className="flex items-center gap-5">
                                    <div className="p-4 bg-amber-500/20 rounded-[1.5rem] border border-amber-500/10">
                                        <Clock className="w-8 h-8 text-amber-500" />
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-black text-white tracking-tighter uppercase">Penjadwalan Otomatis</h3>
                                        <p className="text-white/30 text-xs font-bold uppercase tracking-widest">Konfigurasi waktu putar rutin sistem</p>
                                    </div>
                                </div>
                                <button
                                    onClick={addSchedule}
                                    className="flex items-center gap-3 px-10 py-4 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-black text-xs rounded-2xl transition-all shadow-xl shadow-amber-500/20 active:scale-95 translate-y-0 hover:-translate-y-1"
                                >
                                    <Plus className="w-5 h-5" /> TAMBAH JADWAL BARU
                                </button>
                            </div>

                            <div className="space-y-6">
                                {(!settings.customAudio?.schedules || settings.customAudio.schedules.length === 0) ? (
                                    <div className="py-24 text-center bg-white/5 rounded-[2.5rem] border border-dashed border-white/10 opacity-30">
                                        <Calendar className="w-20 h-20 text-white/20 mx-auto mb-8" />
                                        <p className="text-white/60 text-lg font-black uppercase tracking-tighter">Belum Ada Jadwal Terdaftar</p>
                                        <p className="text-white/20 text-xs mt-2 uppercase tracking-[0.2em]">Klik tombol diatas untuk membuat jadwal pertama Anda</p>
                                    </div>
                                ) : (
                                    settings.customAudio.schedules.map((item, idx) => (
                                        <div key={item.id} className="bg-[var(--color-bg-primary)] border border-white/5 rounded-[2rem] p-8 transition-all hover:bg-white/[0.02] hover:border-amber-500/20 shadow-lg relative group/card">
                                            <div className="flex flex-col xl:flex-row gap-10 items-center">
                                                
                                                {/* Left: Indicator & Time */}
                                                <div className="xl:w-[220px] flex items-center gap-6">
                                                    <div
                                                        className={`w-14 h-7 rounded-full p-1 cursor-pointer transition-all duration-300 ${item.enabled ? 'bg-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.4)]' : 'bg-white/10'}`}
                                                        onClick={() => {
                                                            const newSchedules = [...settings.customAudio.schedules];
                                                            newSchedules[idx] = { ...item, enabled: !item.enabled };
                                                            setSettings({ ...settings, customAudio: { ...settings.customAudio, schedules: newSchedules } });
                                                        }}
                                                    >
                                                        <div className={`w-5 h-5 rounded-full bg-white transition-transform duration-300 ${item.enabled ? 'translate-x-7' : 'translate-x-0'}`} />
                                                    </div>
                                                    
                                                    <div className="flex flex-col">
                                                        <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] mb-1">Trigger Time</span>
                                                        <input
                                                            type="time"
                                                            value={`${item.hour.toString().padStart(2, '0')}:${item.minute.toString().padStart(2, '0')}`}
                                                            onChange={(e) => {
                                                                const [h, m] = e.target.value.split(':').map(Number);
                                                                const newSchedules = [...settings.customAudio.schedules];
                                                                newSchedules[idx] = { ...item, hour: h, minute: m };
                                                                setSettings({ ...settings, customAudio: { ...settings.customAudio, schedules: newSchedules } });
                                                            }}
                                                            className="bg-transparent text-4xl font-black font-mono text-amber-500 outline-none hover:text-amber-400 p-0 transition-colors"
                                                        />
                                                    </div>
                                                </div>

                                                {/* Middle: Days/Type */}
                                                <div className="xl:w-[320px] space-y-4">
                                                    <div className="flex items-center justify-between mb-1">
                                                        <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] ml-1">Repetisi</span>
                                                        <span className="text-[10px] font-black text-amber-500/50 uppercase tracking-widest">{item.type === 'weekly' ? 'Rutin Mingguan' : 'Satu Kali'}</span>
                                                    </div>
                                                    
                                                    {item.type === 'weekly' ? (
                                                        <div className="flex justify-between p-1.5 bg-black/30 rounded-2xl border border-white/5">
                                                            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((day, dIdx) => {
                                                                // Convert to 1-6,0 indexing used in appState (Monday is 1, Sunday is 0)
                                                                // The loop is Sen(0), Sel(1)... Min(6)
                                                                // Sen->1, Sel->2, Rab->3, Kam->4, Jum->5, Sab->6, Min->0
                                                                const dayVal = dIdx === 6 ? 0 : dIdx + 1;
                                                                const isActive = item.days.includes(dayVal);
                                                                return (
                                                                    <button
                                                                        key={dIdx}
                                                                        onClick={() => {
                                                                            const newDays = isActive
                                                                                ? item.days.filter(d => d !== dayVal)
                                                                                : [...item.days, dayVal];
                                                                            const newSchedules = [...settings.customAudio.schedules];
                                                                            newSchedules[idx] = { ...item, days: newDays };
                                                                            setSettings({ ...settings, customAudio: { ...settings.customAudio, schedules: newSchedules } });
                                                                        }}
                                                                        className={`w-8 h-8 rounded-xl text-[9px] font-black transition-all duration-300 ${isActive ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20' : 'text-white/20 hover:bg-white/5 hover:text-white/40'}`}
                                                                    >
                                                                        {day[0]}
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    ) : (
                                                        <input
                                                            type="date"
                                                            value={item.date || ''}
                                                            onChange={(e) => {
                                                                const newSchedules = [...settings.customAudio.schedules];
                                                                newSchedules[idx] = { ...item, date: e.target.value };
                                                                setSettings({ ...settings, customAudio: { ...settings.customAudio, schedules: newSchedules } });
                                                                e.target.blur();
                                                            }}
                                                            className="w-full bg-black/30 border border-white/5 rounded-2xl px-6 py-4 text-xs font-black text-white outline-none focus:ring-1 focus:ring-amber-500/30 transition-all font-mono"
                                                        />
                                                    )}
                                                </div>

                                                {/* Right: Asset & Duration */}
                                                <div className="xl:flex-1 grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
                                                    <div className="space-y-3">
                                                        <label className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] ml-1">Asset Audio</label>
                                                        <div className="relative group/sel">
                                                            <select
                                                                value={item.selectedFile}
                                                                onChange={(e) => {
                                                                    const newSchedules = [...settings.customAudio.schedules];
                                                                    newSchedules[idx] = { ...item, selectedFile: e.target.value };
                                                                    setSettings({ ...settings, customAudio: { ...settings.customAudio, schedules: newSchedules } });
                                                                }}
                                                                className="w-full appearance-none bg-black/40 border border-white/10 rounded-2xl px-5 py-4 outline-none text-[10px] font-black text-amber-500 uppercase tracking-widest cursor-pointer hover:border-amber-500/30 transition-all"
                                                            >
                                                                <option value="">-- PILIH AUDIO --</option>
                                                                {customFiles.map(f => (
                                                                    <option key={f.name} value={f.name}>{f.name.replace(/_/g, ' ').toUpperCase()}</option>
                                                                ))}
                                                            </select>
                                                            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-white/20 group-hover/sel:text-amber-500 transition-colors">
                                                                <ChevronDown className="w-4 h-4" />
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-3">
                                                        <label className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] ml-1">Durasi Playback</label>
                                                        <div className="relative">
                                                            <input
                                                                type="number"
                                                                min={1}
                                                                max={120}
                                                                value={item.duration}
                                                                onChange={(e) => {
                                                                    const newSchedules = [...settings.customAudio.schedules];
                                                                    newSchedules[idx] = { ...item, duration: parseInt(e.target.value) || 1 };
                                                                    setSettings({ ...settings, customAudio: { ...settings.customAudio, schedules: newSchedules } });
                                                                }}
                                                                className="w-full bg-black/30 border border-white/5 rounded-2xl px-5 py-4 pr-16 outline-none text-sm font-mono font-black text-white focus:ring-1 focus:ring-amber-500/30 transition-all"
                                                            />
                                                            <span className="absolute right-5 top-1/2 -translate-y-1/2 text-[9px] font-black text-white/20 uppercase tracking-[0.1em]">MIN</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Absolute Actions */}
                                                <div className="xl:absolute xl:top-8 xl:right-8">
                                                    <button
                                                        onClick={() => {
                                                            if (!confirm('Hapus jadwal ini?')) return;
                                                            const newSchedules = settings.customAudio.schedules.filter(s => s.id !== item.id);
                                                            setSettings({ ...settings, customAudio: { ...settings.customAudio, schedules: newSchedules } });
                                                        }}
                                                        className="p-3 rounded-2xl bg-white/5 hover:bg-rose-500 text-white/10 hover:text-white transition-all duration-300 opacity-100 xl:opacity-0 xl:group-hover/card:opacity-100 xl:translate-x-4 xl:group-hover/card:translate-x-0"
                                                    >
                                                        <Trash2 className="w-5 h-5" />
                                                    </button>
                                                </div>
                                            </div>
                                            
                                            {/* Status Badge Footer */}
                                            <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <div className={`w-1.5 h-1.5 rounded-full ${item.enabled ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                                    <span className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">Next Run:</span>
                                                    <span className="text-[10px] font-black text-[var(--color-accent)] uppercase tracking-tighter">{getNextRunText(item)}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Footer Tip - Glassmorphism style */}
            <div className="bg-gradient-to-br from-indigo-500/10 to-purple-600/10 backdrop-blur-3xl border border-white/5 rounded-[2rem] p-10 shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-indigo-500 to-purple-600" />
                <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
                    <div className="w-20 h-20 rounded-[2rem] bg-white/5 flex items-center justify-center text-4xl shadow-inner group-hover:scale-110 transition-transform duration-500">
                        💡
                    </div>
                    <div className="flex-1 space-y-2 text-center md:text-left">
                        <h4 className="text-xl font-black text-white uppercase tracking-tighter">Pusat Bantuan Audio</h4>
                        <p className="text-white/40 text-sm leading-relaxed font-bold">
                            Gunakan panel di atas untuk mengelola ekosistem audio masjid Anda. 
                            Tab <span className="text-indigo-400">LIBRARY</span> untuk manajemen file, 
                            <span className="text-amber-400">JADWAL</span> untuk otomasi rutin, dan 
                            <span className="text-emerald-400">LIVE</span> untuk pengumuman mendadak. 
                            Pastikan format file adalah <b>MP3</b> untuk kompatibilitas terbaik.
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
