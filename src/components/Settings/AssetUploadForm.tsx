/**
 * Asset Upload Form Component
 * Upload dan kelola gambar untuk Tartil dan Tarhim.
 * 
 * DESAIN: Masing-masing category (tartil/tarhim) hanya 1 file gambar (default.jpg).
 * File disimpan langsung ke SSD, bukan ke memori (Base64).
 */

import { useState, useEffect, useRef } from 'react';
import { Upload, Trash2, Image, Loader2, CheckCircle2 } from 'lucide-react';
import {
    saveOptimizedAsset,
    deleteAsset,
    initializeAssetsDirectory,
    validateMediaFile,
    getAssetUrlIfExists,
} from '../../utils/assetManager';

type AssetCategory = 'tartil' | 'tarhim';

interface ImageSlotProps {
    category: AssetCategory;
    label: string;
    description: string;
    onStatusChange: (category: AssetCategory, hasImage: boolean) => void;
}

const ImageSlot = ({ category, label, description, onStatusChange }: ImageSlotProps) => {
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Saat komponen dibuka, langsung cek apakah file default.jpg sudah ada di SSD
    useEffect(() => {
        const checkExisting = async () => {
            setIsLoading(true);
            const url = await getAssetUrlIfExists('image', category, 'default.jpg');
            setPreviewUrl(url);
            onStatusChange(category, !!url);
            setIsLoading(false);
        };
        checkExisting();
    }, [category]);

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        try {
            // Validasi file
            const validation = await validateMediaFile(file, 'image');
            if (validation.status === 'error') {
                alert(validation.message || 'File tidak valid');
                return;
            }

            // Pastikan direktori sudah ada
            await initializeAssetsDirectory();

            // Baca file & simpan sebagai default.jpg ke SSD
            const arrayBuffer = await file.arrayBuffer();
            const data = new Uint8Array(arrayBuffer);
            await saveOptimizedAsset('image', category, 'default.jpg', data);

            // Refresh preview dari SSD setelah upload
            const newUrl = await getAssetUrlIfExists('image', category, 'default.jpg');
            setPreviewUrl(newUrl);
            onStatusChange(category, !!newUrl);

        } catch (error) {
            console.error(`Error uploading ${category} image:`, error);
            alert('Gagal menyimpan gambar ke SSD.');
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleDelete = async () => {
        if (!confirm(`Hapus gambar ${label} dari SSD?`)) return;

        try {
            await deleteAsset('image', category, 'default.jpg');
            setPreviewUrl(null);
            onStatusChange(category, false);
        } catch (error) {
            console.error(`Error deleting ${category} image:`, error);
        }
    };

    return (
        <div className="bg-[var(--color-bg-secondary)] rounded-2xl border border-[var(--color-border)] overflow-hidden">
            {/* Preview Area */}
            <div className="relative w-full h-48 bg-[var(--color-bg-primary)] flex items-center justify-center overflow-hidden">
                {isLoading ? (
                    <Loader2 className="w-8 h-8 text-[var(--color-text-secondary)] animate-spin" />
                ) : previewUrl ? (
                    <>
                        <img
                            src={previewUrl}
                            alt={`${label} Preview`}
                            className="w-full h-full object-cover"
                        />
                        <div className="absolute top-2 right-2 flex items-center gap-1 bg-emerald-500/90 text-white text-xs font-bold px-2 py-1 rounded-full">
                            <CheckCircle2 className="w-3 h-3" />
                            Tersimpan di SSD
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col items-center gap-2 text-[var(--color-text-secondary)]">
                        <Image className="w-10 h-10 opacity-30" />
                        <span className="text-xs font-bold uppercase tracking-widest opacity-50">Belum Ada Gambar</span>
                    </div>
                )}
            </div>

            {/* Info & Buttons */}
            <div className="p-4">
                <div className="mb-3">
                    <h4 className="font-bold text-[var(--color-text-primary)]">{label}</h4>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-1">{description}</p>
                    <p className="text-[10px] text-[var(--color-text-secondary)] opacity-60 mt-1 font-mono">
                        SSD: jws-assets/images/{category}/default.jpg
                    </p>
                </div>

                <div className="flex gap-2">
                    {/* Upload Button */}
                    <label className="flex-1 cursor-pointer">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleFileSelect}
                            className="hidden"
                            disabled={isUploading}
                        />
                        <div className={`flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-bold transition-all ${
                            isUploading
                                ? 'bg-[var(--color-accent)]/40 text-white cursor-not-allowed'
                                : 'bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/80 text-white'
                        }`}>
                            {isUploading
                                ? <Loader2 className="w-4 h-4 animate-spin" />
                                : <Upload className="w-4 h-4" />
                            }
                            {isUploading ? 'Menyimpan...' : previewUrl ? 'Ganti Gambar' : 'Upload Gambar'}
                        </div>
                    </label>

                    {/* Delete Button */}
                    {previewUrl && !isUploading && (
                        <button
                            onClick={handleDelete}
                            className="p-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/40 transition-colors"
                        >
                            <Trash2 className="w-4 h-4 text-red-400" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

const AssetUploadForm = () => {
    const [status, setStatus] = useState<Record<string, boolean>>({
        tartil: false,
        tarhim: false,
    });

    const handleStatusChange = (category: AssetCategory, hasImage: boolean) => {
        setStatus(prev => ({ ...prev, [category]: hasImage }));
    };

    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-1">
                    🖼️ Image Assets (SSD)
                </h3>
                <p className="text-sm text-[var(--color-text-secondary)]">
                    Upload gambar background untuk state Tartil dan Tarhim. Masing-masing cukup <b>1 gambar</b> yang berlaku untuk semua waktu sholat.
                </p>
            </div>

            {/* Status Bar */}
            <div className="flex items-center gap-4 p-3 bg-[var(--color-bg-secondary)] rounded-xl border border-[var(--color-border)]">
                <span className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-widest">Status SSD:</span>
                {(['tartil', 'tarhim'] as AssetCategory[]).map(cat => (
                    <div key={cat} className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full ${
                        status[cat]
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-red-500/20 text-red-400'
                    }`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${status[cat] ? 'bg-emerald-400' : 'bg-red-400'}`} />
                        {cat.charAt(0).toUpperCase() + cat.slice(1)}: {status[cat] ? 'Ada' : 'Kosong'}
                    </div>
                ))}
            </div>

            {/* Image Slots */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <ImageSlot
                    category="tartil"
                    label="Gambar Tartil"
                    description="Tampil di layar TV saat state Tartil aktif (sebelum adzan). Berlaku untuk semua waktu sholat."
                    onStatusChange={handleStatusChange}
                />
                <ImageSlot
                    category="tarhim"
                    label="Gambar Tarhim"
                    description="Tampil di layar TV saat state Tarhim aktif (saat adzan berkumandang). Berlaku untuk semua waktu sholat."
                    onStatusChange={handleStatusChange}
                />
            </div>

            {/* Info Box */}
            <div className="bg-[var(--color-bg-secondary)] rounded-xl p-4 border border-[var(--color-border)]">
                <p className="text-sm text-[var(--color-text-secondary)]">
                    💡 Gambar disimpan ke:
                </p>
                <code className="text-xs bg-[var(--color-bg-primary)] px-2 py-1 rounded block mt-1">
                    appDataDir/jws-assets/images/tartil/default.jpg
                </code>
                <code className="text-xs bg-[var(--color-bg-primary)] px-2 py-1 rounded block mt-1">
                    appDataDir/jws-assets/images/tarhim/default.jpg
                </code>
                <p className="text-xs text-[var(--color-text-secondary)] mt-2 opacity-60">
                    File audio (tartil/tarhim/adzan) tetap menggunakan file terpisah per waktu sholat (fajr.mp3, dhuhr.mp3, dll).
                </p>
            </div>
        </div>
    );
};

export default AssetUploadForm;
