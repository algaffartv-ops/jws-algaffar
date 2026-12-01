import { useState } from 'react';
import { useAppState } from '../../contexts/AppStateContext';
import { Wallet, Link, RefreshCw, Eye, AlertCircle, Info, Download, QrCode, Sparkles, ExternalLink, CheckCircle2, Loader2, PlayCircle, Landmark, UserCheck, CreditCard } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import QRCode from 'react-qr-code';
import { fetchOnlineFinancialData, FinancialData } from '../../utils/onlineFinance';
import { extractBankDetails } from '../../utils/bankDetails';

const OnlineFinanceSettingsForm = () => {
    const { settings, setSettings } = useAppState();
    const { showToast } = useToast();
    const config = settings.onlineFinance;
    const [testing, setTesting] = useState(false);
    const [testResult, setTestResult] = useState<{ success: boolean; data?: FinancialData; message?: string } | null>(null);

    const handleTestConnection = async () => {
        if (!config.url) {
            showToast("Masukkan URL Data Google Sheets terlebih dahulu.", "error");
            return;
        }
        setTesting(true);
        setTestResult(null);
        try {
            const data = await fetchOnlineFinancialData(config.url);
            setTestResult({ success: true, data });
            showToast("Berhasil terhubung ke Google Sheets!", "success");
        } catch (err: any) {
            const msg = err?.message || 'Gagal memuat data dari spreadsheet';
            setTestResult({ success: false, message: msg });
            showToast(msg, "error");
        } finally {
            setTesting(false);
        }
    };

    const handleChange = (key: string, value: any) => {
        setSettings({
            ...settings,
            onlineFinance: {
                ...config,
                [key]: value
            }
        });
    };

    const updateParamInReportUrl = (url: string, paramName: string, paramValue: string): string => {
        if (!url || !url.includes('?')) return url;
        try {
            const [baseUrl, search] = url.split('?');
            const searchParams = new URLSearchParams(search);
            if (paramValue && paramValue.trim()) {
                searchParams.set(paramName, paramValue.trim());
            } else {
                searchParams.delete(paramName);
            }
            return `${baseUrl}?${searchParams.toString()}`;
        } catch {
            return url;
        }
    };

    const currentBankDetails = extractBankDetails(
        config.bankName,
        config.nomorRekening,
        config.atasNama,
        config.rekening
    );

    const handleBankNameChange = (newBank: string) => {
        const noRek = config.nomorRekening !== undefined ? config.nomorRekening : currentBankDetails.nomorRekening;
        const newCombinedRek = [newBank.trim(), noRek.trim()].filter(Boolean).join(' ');
        let updatedReportUrl = config.reportUrl;
        if (updatedReportUrl && updatedReportUrl.includes('charming-lily-4e4270.netlify.app')) {
            updatedReportUrl = updateParamInReportUrl(updatedReportUrl, 'rek', newCombinedRek);
        }
        setSettings({
            ...settings,
            onlineFinance: {
                ...config,
                bankName: newBank,
                nomorRekening: noRek,
                rekening: newCombinedRek,
                reportUrl: updatedReportUrl
            }
        });
    };

    const handleNomorRekeningChange = (newNoRek: string) => {
        const bank = config.bankName !== undefined ? config.bankName : currentBankDetails.bankName;
        const newCombinedRek = [bank.trim(), newNoRek.trim()].filter(Boolean).join(' ');
        let updatedReportUrl = config.reportUrl;
        if (updatedReportUrl && updatedReportUrl.includes('charming-lily-4e4270.netlify.app')) {
            updatedReportUrl = updateParamInReportUrl(updatedReportUrl, 'rek', newCombinedRek);
        }
        setSettings({
            ...settings,
            onlineFinance: {
                ...config,
                bankName: bank,
                nomorRekening: newNoRek,
                rekening: newCombinedRek,
                reportUrl: updatedReportUrl
            }
        });
    };

    const handleAtasNamaChange = (newAn: string) => {
        let updatedReportUrl = config.reportUrl;
        if (updatedReportUrl && updatedReportUrl.includes('charming-lily-4e4270.netlify.app')) {
            updatedReportUrl = updateParamInReportUrl(updatedReportUrl, 'an', newAn);
        }
        setSettings({
            ...settings,
            onlineFinance: {
                ...config,
                atasNama: newAn,
                reportUrl: updatedReportUrl
            }
        });
    };

    const handleGenerateReportUrl = () => {
        if (!config.url) {
            showToast("Masukkan URL Data Google Sheets terlebih dahulu.", "error");
            return;
        }
        const rawBrand = (settings.brand?.name || 'BABUL GAFFAR').replace(/^Masjid\s+/i, '').toUpperCase();
        const rekVal = (config.rekening || 'Bank Muamalat 86776543').trim();
        const anVal = (config.atasNama || 'DKM Masjid').trim();

        let reportUrl = `https://charming-lily-4e4270.netlify.app/?data=${encodeURIComponent(config.url)}&nama=${encodeURIComponent(rawBrand).replace(/%20/g, '+')}`;
        if (rekVal) {
            reportUrl += `&rek=${encodeURIComponent(rekVal).replace(/%20/g, '+')}`;
        }
        if (anVal) {
            reportUrl += `&an=${encodeURIComponent(anVal).replace(/%20/g, '+')}`;
        }
        handleChange('reportUrl', reportUrl);
        showToast("URL Laporan Detail berhasil dibuat otomatis!", "success");
    };

    const handleOpenReportPreview = () => {
        if (!config.reportUrl) return;
        window.open(config.reportUrl, '_blank');
    };

    const downloadQr = () => {
        const svg = document.getElementById("preview-qr-finance");
        if (!svg) {
            showToast("Terjadi kesalahan: QR Code tidak ditemukan.", "error");
            return;
        }

        const svgClone = svg.cloneNode(true) as SVGSVGElement;
        svgClone.setAttribute("width", "800");
        svgClone.setAttribute("height", "800");

        const svgData = new XMLSerializer().serializeToString(svgClone);
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const img = new Image();

        const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(svgBlob);

        img.onload = () => {
            canvas.width = 1000;
            canvas.height = 1200;
            if (ctx) {
                ctx.fillStyle = "white";
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                ctx.drawImage(img, 100, 100, 800, 800);

                ctx.fillStyle = "black";
                ctx.font = "bold 45px sans-serif";
                ctx.textAlign = "center";
                ctx.fillText("LAPORAN KEUANGAN DETAIL", canvas.width / 2, 970);

                const rekText = config.rekening || 'Bank Muamalat 86776543';
                const anText = config.atasNama || 'DKM Masjid';
                ctx.font = "bold 24px sans-serif";
                ctx.fillStyle = "#059669";
                ctx.fillText(`${rekText} (a.n. ${anText})`, canvas.width / 2, 1025);

                ctx.font = "26px sans-serif";
                ctx.fillStyle = "#666666";
                ctx.fillText("JWS DIGITAL MASJID", canvas.width / 2, 1080);

                const pngFile = canvas.toDataURL("image/png");
                const downloadLink = document.createElement("a");
                downloadLink.download = `QR_LAPORAN_KEUANGAN.png`;
                downloadLink.href = pngFile;
                document.body.appendChild(downloadLink);
                downloadLink.click();
                document.body.removeChild(downloadLink);

                showToast("Download Berhasil! QR Code Laporan telah disimpan.", "success");

                URL.revokeObjectURL(url);
            }
        };
        img.src = url;
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-2 mb-4">
                <Wallet className="w-5 h-5 text-[var(--color-accent)]" />
                <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Keuangan Online (Google Sheets)</h3>
            </div>

            <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-6">
                {/* Enable Toggle */}
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10">
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${config.enabled ? 'bg-emerald-500/20 text-emerald-500' : 'bg-zinc-500/20 text-zinc-500'}`}>
                            <RefreshCw className={`w-5 h-5 ${config.enabled ? 'animate-spin-slow' : ''}`} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <p className="font-bold text-white">Fitur Keuangan Online (Google Sheets)</p>
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${config.enabled ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-600/30 text-zinc-400'}`}>
                                    {config.enabled ? 'AKTIF' : 'NON-AKTIF'}
                                </span>
                            </div>
                            <p className="text-xs text-white/50">Hubungkan JWS dengan Google Sheets untuk sinkronisasi kas & QR laporan</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => handleChange('enabled', !config.enabled)}
                        className={`w-14 h-8 rounded-full relative transition-colors duration-300 shrink-0 ${config.enabled ? 'bg-emerald-500' : 'bg-zinc-600'}`}
                        title={config.enabled ? 'Nonaktifkan Keuangan Online' : 'Aktifkan Keuangan Online'}
                    >
                        <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all duration-300 ${config.enabled ? 'left-7' : 'left-1'}`} />
                    </button>
                </div>

                {config.enabled && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                        {/* Information Banner */}
                        <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-start gap-3">
                            <Info className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                            <div className="text-xs text-emerald-200/90 space-y-1">
                                <p className="font-semibold text-emerald-300">Tentang Laporan Keuangan Online vs Laporan Kas Jum'at:</p>
                                <p>
                                    Modul ini menampilkan <strong>Laporan Kas Umum / Keseluruhan Masjid</strong> via Google Sheets. Laporan ini berdiri sendiri dan tidak menimpa pembukuan <strong>Laporan Kas Infaq Jum'at</strong> (kecuali jika pada tab Jum'at Anda sengaja memilih opsi sumber Google Sheets).
                                </p>
                            </div>
                        </div>
                        {/* URL Endpoint */}
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-white/70 flex items-center gap-2">
                                <Link className="w-4 h-4" />
                                URL Data (Google Sheets JSON/CSV)
                            </label>
                            <input
                                type="text"
                                value={config.url}
                                onChange={(e) => handleChange('url', e.target.value)}
                                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[var(--color-accent)]"
                                placeholder="https://..."
                            />
                            <div className="flex items-center justify-between text-[10px] text-white/40">
                                <span className="italic">Pastikan Link Google Sheets sudah di-publish ke web (format CSV).</span>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={handleTestConnection}
                                    disabled={testing || !config.url}
                                    className="px-3 py-1.5 bg-blue-600/30 hover:bg-blue-600/50 text-blue-300 border border-blue-500/30 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                                >
                                    {testing ? (
                                        <>
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            Menguji Data...
                                        </>
                                    ) : (
                                        <>
                                            <PlayCircle className="w-3.5 h-3.5" />
                                            Uji Data Online
                                        </>
                                    )}
                                </button>
                                {config.url && (
                                    <button
                                        type="button"
                                        onClick={handleGenerateReportUrl}
                                        className="text-[var(--color-accent)] hover:underline flex items-center gap-1 font-semibold text-[11px]"
                                    >
                                        <Sparkles className="w-3 h-3" />
                                        Buat Otomatis URL Laporan
                                    </button>
                                )}
                            </div>

                            {/* Test Result Display */}
                            {testResult && (
                                <div className={`p-4 rounded-xl border text-xs space-y-2 animate-in fade-in ${testResult.success ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-200' : 'bg-rose-950/40 border-rose-500/30 text-rose-200'}`}>
                                    <div className="flex items-center gap-2 font-bold text-sm">
                                        {testResult.success ? (
                                            <>
                                                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                                <span className="text-emerald-400">Data Berhasil Terbaca</span>
                                            </>
                                        ) : (
                                            <>
                                                <AlertCircle className="w-4 h-4 text-rose-400" />
                                                <span className="text-rose-400">Gagal Terhubung</span>
                                            </>
                                        )}
                                    </div>
                                    {testResult.success && testResult.data && (
                                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-emerald-500/20 text-center">
                                            <div className="bg-black/30 p-2 rounded-lg">
                                                <p className="text-[10px] text-white/50">Saldo Kas</p>
                                                <p className="font-bold text-emerald-300">Rp {testResult.data.balance.toLocaleString('id-ID')}</p>
                                            </div>
                                            <div className="bg-black/30 p-2 rounded-lg">
                                                <p className="text-[10px] text-white/50">Total Pemasukan</p>
                                                <p className="font-bold text-emerald-400">Rp {testResult.data.income.toLocaleString('id-ID')}</p>
                                            </div>
                                            <div className="bg-black/30 p-2 rounded-lg">
                                                <p className="text-[10px] text-white/50">Total Pengeluaran</p>
                                                <p className="font-bold text-rose-300">Rp {testResult.data.expense.toLocaleString('id-ID')}</p>
                                            </div>
                                        </div>
                                    )}
                                    {testResult.success && testResult.data && (
                                        <p className="text-[10px] text-white/50">
                                            Update Terakhir: {testResult.data.lastUpdated} | Jumlah transaksi terbaca: {testResult.data.recentTransactions.length} baris
                                        </p>
                                    )}
                                    {!testResult.success && (
                                        <p className="text-xs text-rose-300">{testResult.message}</p>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Rincian Bank, Nomor Rekening & Atas Nama */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-white/5 rounded-xl border border-white/10">
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-white/70 flex items-center gap-2">
                                    <Landmark className="w-4 h-4 text-emerald-400" />
                                    Nama Bank
                                </label>
                                <input
                                    type="text"
                                    value={config.bankName !== undefined ? config.bankName : currentBankDetails.bankName}
                                    onChange={(e) => handleBankNameChange(e.target.value)}
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[var(--color-accent)] text-sm uppercase"
                                    placeholder="Contoh: Bank Muamalat / BSI"
                                />
                                <p className="text-[10px] text-white/40 italic">Nama lembaga perbankan.</p>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-bold text-white/70 flex items-center gap-2">
                                    <CreditCard className="w-4 h-4 text-emerald-400" />
                                    Nomor Rekening
                                </label>
                                <input
                                    type="text"
                                    value={config.nomorRekening !== undefined ? config.nomorRekening : currentBankDetails.nomorRekening}
                                    onChange={(e) => handleNomorRekeningChange(e.target.value)}
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-[#fde047] font-mono font-bold focus:outline-none focus:border-[var(--color-accent)] text-sm tracking-wider"
                                    placeholder="Contoh: 86776543"
                                />
                                <p className="text-[10px] text-white/40 italic">Nomor rekening transfer masjid.</p>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-bold text-white/70 flex items-center gap-2">
                                    <UserCheck className="w-4 h-4 text-emerald-400" />
                                    Atas Nama Rekening (a.n.)
                                </label>
                                <input
                                    type="text"
                                    value={config.atasNama !== undefined ? config.atasNama : currentBankDetails.atasNama}
                                    onChange={(e) => handleAtasNamaChange(e.target.value)}
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[var(--color-accent)] text-sm"
                                    placeholder="Contoh: DKM Masjid Babul Gaffar"
                                />
                                <p className="text-[10px] text-white/40 italic">Nama pemilik rekening pada web laporan.</p>
                            </div>
                        </div>

                        {/* Report URL */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-sm font-bold text-white/70 flex items-center gap-2">
                                    <Eye className="w-4 h-4" />
                                    URL Laporan Detail (Untuk QR Code)
                                </label>
                                {config.reportUrl && (
                                    <button
                                        type="button"
                                        onClick={handleOpenReportPreview}
                                        className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-medium transition-colors"
                                    >
                                        <ExternalLink className="w-3 h-3" />
                                        Uji Laporan Web
                                    </button>
                                )}
                            </div>
                            <input
                                type="text"
                                value={config.reportUrl}
                                onChange={(e) => handleChange('reportUrl', e.target.value)}
                                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[var(--color-accent)]"
                                placeholder="https://..."
                            />
                            <p className="text-[10px] text-white/40 italic">Link ini akan muncul di QR Code saat slide keuangan aktif.</p>
                        </div>

                        {/* Refresh Interval */}
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-white/70 flex items-center gap-2">
                                <RefreshCw className="w-4 h-4" />
                                Interval Update (Menit)
                            </label>
                            <div className="flex items-center gap-4">
                                <input
                                    type="range"
                                    min="1"
                                    max="120"
                                    value={config.refreshInterval}
                                    onChange={(e) => handleChange('refreshInterval', parseInt(e.target.value))}
                                    className="flex-1 accent-[var(--color-accent)]"
                                />
                                <span className="bg-[var(--color-accent)]/20 text-[var(--color-accent)] px-3 py-1 rounded-lg font-bold min-w-[60px] text-center">
                                    {config.refreshInterval}m
                                </span>
                            </div>
                        </div>
                    </div>
                )}

                {/* QR Preview Section (only shown when Keuangan Online is enabled) */}
                {config.enabled && config.reportUrl && (
                    <div className="mt-8 bg-gradient-to-br from-zinc-900 to-black rounded-2xl p-6 border border-white/5 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <QrCode size={120} className="text-[var(--color-accent)]" />
                        </div>
                        <div className="relative z-10 flex gap-6 items-center">
                            <div className="bg-white p-2 rounded-xl shadow-xl flex flex-col items-center gap-2">
                                <QRCode
                                    id="preview-qr-finance"
                                    value={config.reportUrl}
                                    size={128}
                                    style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                                    viewBox={`0 0 256 256`}
                                />
                            </div>
                            <div className="flex-1 space-y-3">
                                <div className="space-y-1">
                                    <p className="text-[10px] text-[var(--color-accent)] font-black uppercase tracking-widest">Preview QR Laporan</p>
                                    <h4 className="text-xl font-bold text-white">Laporan Keuangan Online</h4>
                                    {(currentBankDetails.bankName || currentBankDetails.nomorRekening || currentBankDetails.atasNama) && (
                                        <div className="text-xs space-y-0.5">
                                            <p className="font-bold text-emerald-400">
                                                {currentBankDetails.bankName} {currentBankDetails.nomorRekening && `• No. ${currentBankDetails.nomorRekening}`}
                                            </p>
                                            {currentBankDetails.atasNama && (
                                                <p className="text-[11px] text-white/60">a.n. {currentBankDetails.atasNama}</p>
                                            )}
                                        </div>
                                    )}
                                    <p className="text-xs text-white/40 truncate max-w-[200px]">{config.reportUrl}</p>
                                </div>
                                <button
                                    onClick={downloadQr}
                                    className="flex items-center gap-2 px-4 py-2 bg-[var(--color-accent)] hover:opacity-90 text-[var(--color-accent-content)] rounded-lg text-sm font-bold transition-all shadow-lg"
                                >
                                    <Download className="w-4 h-4" />
                                    DOWNLOAD QR
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Hint Box (only shown when Keuangan Online is enabled) */}
            {config.enabled && (
                <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl flex gap-3">
                    <Info className="w-6 h-6 text-blue-400 shrink-0" />
                    <div className="text-sm text-blue-100/70 space-y-2">
                        <p><strong>Cara Integrasi:</strong></p>
                        <ol className="list-decimal list-inside space-y-1">
                            <li>Buka Google Sheets laporan keuangan Anda.</li>
                            <li>Klik <strong>File &gt; Share &gt; Publish to web</strong>.</li>
                            <li>Pilih <strong>Comma-separated values (.csv)</strong> atau <strong>Web Page</strong>.</li>
                            <li>Copy link tersebut ke input <strong>URL Data</strong> di atas.</li>
                        </ol>
                    </div>
                </div>
            )}

            {!config.enabled && (
                <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-amber-500" />
                    <p className="text-xs text-amber-200/70">Fitur Keuangan Online sedang dinonaktifkan. Aktifkan saklar di atas untuk mengatur sinkronisasi Google Sheets & QR Laporan.</p>
                </div>
            )}
        </div>
    );
};

export default OnlineFinanceSettingsForm;
