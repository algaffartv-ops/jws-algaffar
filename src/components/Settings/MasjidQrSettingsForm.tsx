import React from 'react';
import QRCode from 'react-qr-code';
import { QrCode, Link as LinkIcon, Type, Download, Landmark, CreditCard, UserCheck } from 'lucide-react';
import { AppStateSettings } from '../../types/appState';
import { useToast } from '../../contexts/ToastContext';

interface MasjidQrSettingsFormProps {
    settings: AppStateSettings;
    onSettingsChange: (settings: AppStateSettings) => void;
}

const MasjidQrSettingsForm: React.FC<MasjidQrSettingsFormProps> = ({
    settings,
    onSettingsChange,
}) => {
    const qr = settings.masjidQr;
    const { showToast } = useToast();

    const downloadQr = () => {
        const svg = document.getElementById("preview-qr-infaq");
        if (!svg) {
            showToast("Terjadi kesalahan: QR Code tidak ditemukan.", "error");
            return;
        }

        // Tambahkan namespace XML jika belum ada
        const svgClone = svg.cloneNode(true) as SVGSVGElement;
        svgClone.setAttribute("width", "800");
        svgClone.setAttribute("height", "800");

        const svgData = new XMLSerializer().serializeToString(svgClone);
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const img = new Image();

        // Gunakan Blob untuk mendukung karakter khusus/Unicode
        const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(svgBlob);

        img.onload = () => {
            canvas.width = 1000;
            canvas.height = 1200;
            if (ctx) {
                // Latar belakang putih
                ctx.fillStyle = "white";
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                // Gambar QR Code (Skala diperbesar agar tajam)
                ctx.drawImage(img, 100, 100, 800, 800);

                // Tambahkan Label Nama Masjid
                ctx.fillStyle = "black";
                ctx.font = "bold 50px sans-serif";
                ctx.textAlign = "center";
                ctx.fillText(qr.label || "QR INFAQ", canvas.width / 2, 1000);

                ctx.font = "30px sans-serif";
                ctx.fillStyle = "#666666";
                ctx.fillText("JWS DIGITAL MASJID", canvas.width / 2, 1080);

                // Download File
                const pngFile = canvas.toDataURL("image/png");
                const downloadLink = document.createElement("a");
                downloadLink.download = `QR_INFAQ_${(qr.label || 'Masjid').replace(/\s+/g, '_')}.png`;
                downloadLink.href = pngFile;
                document.body.appendChild(downloadLink);
                downloadLink.click();
                document.body.removeChild(downloadLink);

                showToast("Download Berhasil! QR Code telah disimpan.", "success");

                // Cleanup
                URL.revokeObjectURL(url);
            }
        };
        img.src = url;
    };

    const handleChange = (updates: Partial<typeof qr>) => {
        onSettingsChange({
            ...settings,
            masjidQr: { ...qr, ...updates }
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-blue-500/10 rounded-lg">
                    <QrCode className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                    <h3 className="text-xl font-bold text-[var(--color-text-primary)]">QR Code Infaq Digital</h3>
                    <p className="text-sm text-[var(--color-text-secondary)]">Kelola tautan dan label QR Code yang tampil di layar utama.</p>
                </div>
            </div>

            <div className="bg-[var(--color-bg-secondary)] rounded-2xl p-6 border border-[var(--color-border)] space-y-6">
                {/* Enabled Toggle */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${qr.enabled ? 'bg-emerald-500/20' : 'bg-zinc-500/10'}`}>
                            <QrCode className={`w-5 h-5 ${qr.enabled ? 'text-emerald-400' : 'text-zinc-500'}`} />
                        </div>
                        <div>
                            <p className="font-bold text-[var(--color-text-primary)]">Tampilkan QR Code</p>
                            <p className="text-xs text-[var(--color-text-secondary)]">Aktifkan QR Code di pojok kanan bawah slide.</p>
                        </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={qr.enabled}
                            onChange={(e) => handleChange({ enabled: e.target.checked })}
                        />
                        <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                </div>

                {qr.enabled && (
                    <>
                <div className="h-px bg-[var(--color-border)] w-full"></div>

                {/* Link Input */}
                <div className="space-y-2">
                    <label className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
                        <LinkIcon className="w-4 h-4 text-blue-400" />
                        Tautan QR (Link)
                    </label>
                    <input
                        type="text"
                        value={qr.link}
                        onChange={(e) => handleChange({ link: e.target.value })}
                        placeholder="https://..."
                        className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl px-4 py-3 text-[var(--color-text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all font-mono text-sm"
                    />
                    <p className="text-[10px] text-[var(--color-text-secondary)] italic">
                        * Contoh: Link donasi, website masjid, atau Google Maps.
                    </p>
                </div>

                {/* Label Input */}
                <div className="space-y-2">
                    <label className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
                        <Type className="w-4 h-4 text-purple-400" />
                        Label Teks
                    </label>
                    <input
                        type="text"
                        value={qr.label}
                        onChange={(e) => handleChange({ label: e.target.value })}
                        placeholder="Infaq Digital Masjid"
                        className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl px-4 py-3 text-[var(--color-text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    />
                </div>

                <div className="h-px bg-[var(--color-border)] w-full"></div>

                {/* Rincian Rekening Infaq Khusus (Opsional) */}
                <div className="space-y-3">
                    <div>
                        <p className="text-sm font-bold text-[var(--color-text-primary)]">Rincian Rekening Infaq (Opsional)</p>
                        <p className="text-xs text-[var(--color-text-secondary)]">Kosongkan jika ingin otomatis mengikuti rekening kas masjid.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                        <div className="space-y-1.5">
                            <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-text-primary)]">
                                <Landmark className="w-3.5 h-3.5 text-emerald-400" />
                                Nama Bank
                            </label>
                            <input
                                type="text"
                                value={qr.bankName || ''}
                                onChange={(e) => handleChange({ bankName: e.target.value })}
                                placeholder="Default Kas Masjid"
                                className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] focus:ring-2 focus:ring-blue-500 outline-none uppercase"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-text-primary)]">
                                <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
                                Nomor Rekening
                            </label>
                            <input
                                type="text"
                                value={qr.nomorRekening || ''}
                                onChange={(e) => handleChange({ nomorRekening: e.target.value })}
                                placeholder="Contoh: 86776543"
                                className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[#fde047] font-mono font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-text-primary)]">
                                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                                Atas Nama (a.n.)
                            </label>
                            <input
                                type="text"
                                value={qr.atasNama || ''}
                                onChange={(e) => handleChange({ atasNama: e.target.value })}
                                placeholder="Default Kas Masjid"
                                className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                        </div>
                    </div>
                </div>
                    </>
                )}
            </div>

            {/* Preview Card */}
            {qr.enabled && (
            <div className="bg-gradient-to-br from-zinc-900 to-black rounded-2xl p-6 border border-white/5 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                    <QrCode size={120} />
                </div>
                <div className="relative z-10 flex gap-6 items-center">
                    <div className="bg-white p-2 rounded-xl shadow-xl flex flex-col items-center gap-2">
                        {qr.link ? (
                            <QRCode
                                id="preview-qr-infaq"
                                value={qr.link}
                                size={128}
                                style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                                viewBox={`0 0 256 256`}
                            />
                        ) : (
                            <div className="w-24 h-24 bg-zinc-200 animate-pulse flex items-center justify-center text-zinc-400 text-[10px] text-center p-2">
                                BELUM ADA LINK
                            </div>
                        )}
                    </div>
                    <div className="flex-1 space-y-3">
                        <div className="space-y-1">
                            <p className="text-[10px] text-blue-400 font-black uppercase tracking-widest">Tampilan di Layar</p>
                            <h4 className="text-xl font-bold text-white">{qr.label || 'Tanpa Label'}</h4>
                            <p className="text-xs text-zinc-500 truncate max-w-[200px]">{qr.link || 'Tautan belum diatur'}</p>
                            {(qr.bankName || qr.nomorRekening) && (
                                <p className="text-xs font-semibold text-emerald-400">
                                    {qr.bankName} {qr.nomorRekening && `• No. ${qr.nomorRekening}`}
                                    {qr.atasNama && ` (a.n. ${qr.atasNama})`}
                                </p>
                            )}
                        </div>

                        {qr.link && (
                            <button
                                onClick={downloadQr}
                                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-bold transition-all shadow-lg"
                            >
                                <Download className="w-4 h-4" />
                                DOWNLOAD QR
                            </button>
                        )}
                    </div>
                </div>
            </div>
            )}
        </div>
    );
};

export default MasjidQrSettingsForm;
