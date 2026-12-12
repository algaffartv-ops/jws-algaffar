// JWS Application State Types
import { SwitchSettings, DEFAULT_SWITCH_SETTINGS } from './switchSettings';

/**
 * 10 Application States for JWS Prayer Display
 * Includes 3 special states for Friday (Jum'at) prayer
 */
export type AppState =
    | 'standby'           // Default state - Main screen display
    | 'tartil'            // Main screen + Tartil image, Audio Tartil playing
    | 'tarhim'            // Main screen + Tarhim image, Audio Tarhim playing
    | 'adzan'             // Fullscreen Adzan + countdown, Audio Adzan playing
    | 'doa_adzan'         // Fullscreen Do'a setelah adzan (Text/Image) + countdown
    | 'menunggu_iqomah'   // Fullscreen Iqomah countdown
    | 'pelaksanaan_sholat' // Fullscreen Sholat countdown
    | 'waktu_jumat'       // Fullscreen Jumat - waiting for khutbah (countdown)
    | 'khutbah'           // Fullscreen Khutbah countdown
    | 'pelaksanaan_jumat' // Fullscreen Sholat Jumat countdown
    | 'tarawih'           // Fullscreen Ramadhan slideshow (after Isha)
    | 'ceramah_tarawih'   // Fullscreen Ceramah Tarawih (after slides / before sholat)
    | 'sholat_tarawih'    // Fullscreen Sholat Tarawih (after slides)
    | 'idul_fitri'        // Fullscreen Idul Fitri slideshow
    | 'sholat_idul_fitri' // Fullscreen Sholat Idul Fitri (after slides)
    | 'khutbah_idul_fitri' // Fullscreen Khutbah Idul Fitri (after sholat)
    | 'idul_fitri_standby' // Standby display during Idul Fitri rotation
    | 'idul_adha'         // Fullscreen Idul Adha slideshow
    | 'sholat_idul_adha'  // Fullscreen Sholat Idul Adha (after slides)
    | 'khutbah_idul_adha' // Fullscreen Khutbah Idul Adha (after sholat)
    | 'idul_adha_standby' // Standby display during Idul Adha rotation
    | 'info_qurban'       // Fullscreen Info Qurban slideshow
    | 'standby_slideshow' // Fullscreen slideshow alternating with main screen
    | 'live'              // Fullscreen Live YouTube stream
    | 'masjid_qr'         // Fullscreen QR Code for donations
    | 'finance_qr'        // Fullscreen QR Code for financial report
    | 'online_finance'    // Fullscreen Online Finance report
    | 'screensaver';      // Fullscreen screensaver (night mode)

/**
 * Prayer IDs for the 5 mandatory prayers
 */
export type PrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

/**
 * Extended prayer IDs including optional times
 */
export type ExtendedPrayerId = PrayerId | 'imsak' | 'sunrise' | 'dhuha';

/**
 * State machine settings per prayer
 */
export interface PrayerStateSettings {
    isAdzan: boolean;           // Play adzan for this prayer?
    isTartil: boolean;          // Play tartil for this prayer?
    isTarhim: boolean;          // Play tarhim for this prayer?
    tartilDuration: number;     // Minutes before prayer to start tartil
    tarhimDuration: number; // minutes before adzan
    adzanDuration: number; // minutes for adzan (if isAdzan=false)
    iqomahDuration: number; // minutes after adzaniqomah countdown
    sholatDuration: number;     // Minutes for sholat duration countdown
    imamName?: string;          // Imam name for this specific prayer
    muadzinName?: string;       // Muadzin name shown on Adzan screen when manual adzan (!isAdzan)
    muadzin?: string;           // Alias for alGaffar_tv Android backup compatibility
    sholatMessage?: string;     // Message for this specific prayer
    adzanTagline?: string;      // Tagline on Adzan Screen (e.g., Panggilan Suci)
    adzanMessage?: string;      // Quote/Message on Adzan Screen
}

/**
 * Default settings for each prayer
 */
export const DEFAULT_PRAYER_STATE_SETTINGS: Record<PrayerId, PrayerStateSettings> = {
    fajr: { isAdzan: false, isTartil: false, isTarhim: false, tartilDuration: 20, tarhimDuration: 5, adzanDuration: 5, iqomahDuration: 10, sholatDuration: 15, sholatMessage: 'Rapatkan Shaf dan Matikan Gadget', adzanTagline: 'Panggilan Suci', adzanMessage: 'Fajar Menyingsing, Saatnya Bersujud' },
    dhuhr: { isAdzan: false, isTartil: false, isTarhim: false, tartilDuration: 20, tarhimDuration: 5, adzanDuration: 5, iqomahDuration: 10, sholatDuration: 10, sholatMessage: 'Rapatkan Shaf dan Matikan Gadget', adzanTagline: 'Panggilan Suci', adzanMessage: 'Cahaya Terang, Hati Tenang Dalam Shalat' },
    asr: { isAdzan: false, isTartil: false, isTarhim: false, tartilDuration: 20, tarhimDuration: 5, adzanDuration: 5, iqomahDuration: 10, sholatDuration: 10, sholatMessage: 'Rapatkan Shaf dan Matikan Gadget', adzanTagline: 'Panggilan Suci', adzanMessage: 'Sore Berkah, Langkah Menuju Kemenangan' },
    maghrib: { isAdzan: false, isTartil: false, isTarhim: false, tartilDuration: 15, tarhimDuration: 5, adzanDuration: 5, iqomahDuration: 5, sholatDuration: 10, sholatMessage: 'Rapatkan Shaf dan Matikan Gadget', adzanTagline: 'Panggilan Suci', adzanMessage: 'Tenggelam Mentari, Terbitlah Kedamaian Hati' },
    isha: { isAdzan: false, isTartil: false, isTarhim: false, tartilDuration: 20, tarhimDuration: 5, adzanDuration: 5, iqomahDuration: 10, sholatDuration: 15, sholatMessage: 'Rapatkan Shaf dan Matikan Gadget', adzanTagline: 'Panggilan Suci', adzanMessage: 'Malam Menjemput, Mengadu Di Depan Sang Pencipta' },
};

/**
 * Screensaver time settings
 */
export interface ScreensaverSchedule {
    enabled: boolean;
    startHour: number;
    startMinute: number;
    endHour: number;
    endMinute: number;
}

export interface ScreensaverSettings {
    enabled: boolean;
    startHour: number;  // Deprecated: use schedules
    startMinute: number; // Deprecated: use schedules
    endHour: number;    // Deprecated: use schedules
    endMinute: number;  // Deprecated: use schedules
    schedules: ScreensaverSchedule[];
}

export const DEFAULT_SCREENSAVER_SETTINGS: ScreensaverSettings = {
    enabled: true,
    startHour: 21,
    startMinute: 30,
    endHour: 3,
    endMinute: 0,
    schedules: [
        {
            enabled: true,
            startHour: 21,
            startMinute: 30,
            endHour: 3,
            endMinute: 0
        }
    ]
};

/**
 * Friday (Jum'at) prayer settings
 */
export interface PetugasJumat {
    selectedDate: string; // Tanggal panggung (YYYY-MM-DD)
    records: Record<string, {
        khotib: string;
        imam: string;
        muadzin: string;
    }>;
    // Current/Legacy fields
    khotib: string;
    imam: string;
    muadzin: string;
}


export interface FinanceEntry {
    id: string;
    description: string;
    amount: number;
    type: 'in' | 'out';
}

export interface KeuanganJumat {
    saldoAwal: number;
    selectedDate: string;   // Tanggal laporan (YYYY-MM-DD)
    records: Record<string, {
        pemasukan: number;
        pengeluaran: number;
        entries?: FinanceEntry[];
    }>;
    source?: 'manual' | 'online'; // 'manual' = Input lokal Jum'at, 'online' = Ambil dari Google Sheets
    customTitle?: string; // Judul khusus (default: "Laporan Infaq Kas Jum'at")
    qrType?: 'text_summary' | 'custom_url'; // 'text_summary' = Teks Ringkasan Offline, 'custom_url' = Link Web
    qrCustomUrl?: string; // URL jika qrType === 'custom_url'
    // Legacy fields kept for compatibility
    saldoMingguLalu?: number;
    pemasukan?: number;
    pengeluaran?: number;
}

/**
 * Friday (Jum'at) prayer settings
 */
export interface JumatSettings {
    enabled: boolean;             // Master toggle for Friday mode
    waktuJumatDuration: number;   // Minutes for waiting before khutbah (default 12)
    khutbahDuration: number;      // Minutes for khutbah duration (default 30)
    sholatJumatDuration: number;  // Minutes for sholat Jum'at (default 20)
    petugas: PetugasJumat;
    keuangan: KeuanganJumat;
    khutbahMessage?: string;
    sholatMessage?: string;
}

export interface OnlineFinanceSettings {
    enabled: boolean;
    type: 'google_sheets' | 'api';
    url: string; // URL to Google Sheet CSV or JSON API
    refreshInterval: number; // in minutes
    reportUrl: string; // Detailed report URL (for QR Code)
    bankName?: string; // e.g. "Bank Muamalat"
    nomorRekening?: string; // e.g. "86776543"
    rekening?: string; // Bank name & account number, e.g. "Bank Muamalat 86776543"
    atasNama?: string; // Account holder name (a.n.), e.g. "DKM Masjid Babul Gaffar"
}

export const DEFAULT_ONLINE_FINANCE_SETTINGS: OnlineFinanceSettings = {
    enabled: true,
    type: 'google_sheets',
    url: 'https://docs.google.com/spreadsheets/d/1wBdN9ylEZSzN7hHe8_BkYRT0BGNFUbnJG1v9F3_uwIE/edit?usp=sharing',
    refreshInterval: 15,
    reportUrl: 'https://charming-lily-4e4270.netlify.app/?data=https%3A%2F%2Fdocs.google.com%2Fspreadsheets%2Fd%2F1wBdN9ylEZSzN7hHe8_BkYRT0BGNFUbnJG1v9F3_uwIE%2Fedit%3Fusp%3Dsharing&nama=BABUL+GAFFAR&rek=Bank+Muamalat+86776543&an=DKM+Masjid',
    bankName: 'Bank Muamalat',
    nomorRekening: '86776543',
    rekening: 'Bank Muamalat 86776543',
    atasNama: 'DKM Masjid',
};

export const DEFAULT_JUMAT_SETTINGS: JumatSettings = {
    enabled: true,
    waktuJumatDuration: 12,
    khutbahDuration: 30,
    sholatJumatDuration: 20,
    petugas: {
        selectedDate: new Date().toISOString().split('T')[0],
        records: {},
        khotib: 'Ust. Fulan',
        imam: 'Ust. Fulan',
        muadzin: 'Bpk. Fulan'
    },

    khutbahMessage: 'Harap Tenang dan Menyimak Khutbah',
    sholatMessage: 'Rapatkan Shaf dan Matikan Gadget',
    keuangan: {
        saldoAwal: 0,
        selectedDate: new Date().toISOString().split('T')[0],
        records: {},
        source: 'manual',
        customTitle: "Laporan Infaq Kas Jum'at",
        qrType: 'text_summary',
        qrCustomUrl: ''
    }
};

export interface BrandSettings {
    name: string;
    address: string;
    logo?: string; // URL or base64
    titleFontSize?: number;   // Font size Nama Masjid di header (px pada kanvas 1080p, default 44)
    addressFontSize?: number; // Font size Alamat di header (px pada kanvas 1080p, default 24)
}

export const DEFAULT_BRAND_SETTINGS: BrandSettings = {
    name: 'Masjid Babul Gaffar',
    address: 'Jl. Tamalaki Tahombu, Kolaka, Sultra',
    logo: '/alGaffar.png',
    titleFontSize: 44,
    addressFontSize: 24,
};

// ==================== RAMADHAN TYPES ====================

/**
 * Petugas Malam Ramadhan
 */
export interface PetugasRamadhan {
    penceramah: Record<number, string>; // Malam Ke -> Nama
    imamTarawih: string;
    imamWitir: string;
}

/**
 * Laporan Kas Ramadhan
 */
export interface KeuanganRamadhan {
    malamKe: number;         // Malam Ramadhan hari ke-...
    tahun: string;           // Tahun Hijriyah
    saldoAwal: number;
    penerimaanPria: number;
    penerimaanWanita: number;
    pengeluaran: number;
    records: Record<number, {
        penerimaanPria: number;
        penerimaanWanita: number;
        pengeluaran: number;
    }>;
}


/**
 * Takjil Schedule - 30 days, each day has multiple names
 */
export type TakjilSchedule = Record<number, string[]>;

/**
 * Sirine Settings
 */
export interface SirineSettings {
    enabled: boolean;
    audioFile?: string;      // path ke file audio sirine
    repeatCount: number;     // berapa kali repeat
    triggers: {
        berbuka: boolean;    // saat Maghrib tiba
        sahur: boolean;      // jam sahur (configurable)
        sahurHour: number;   // jam sahur (default: 3)
        sahurMinute: number; // menit sahur (default: 0)
        imsak: boolean;      // saat Imsak tiba
    };
}

/**
 * Ramadhan Settings
 */
export interface RamadhanSettings {
    isRamadhan: boolean;          // Toggle master on/off
    petugas: PetugasRamadhan;
    keuangan: KeuanganRamadhan;
    takjilSchedule: TakjilSchedule; // Jadwal pembawa takjil 30 hari
    // Removed `slideDurations` and `slideEnabled` as they are handled globally
    tarawihDuration: number;      // Durasi Slide Tarawih sebelum Ceramah (menit)
    ceramahDuration: number;      // Durasi Ceramah Ramadhan (menit)
    sholatTarawihDuration: number; // Durasi Sholat Tarawih (menit)
    totalRepeat: number;          // berapa kali ALL slides diulang DEPRECATED but kept for compatibility
    isLaporanAkhir: boolean;      // Toggle Laporan Akhir mode
    sirine: SirineSettings;
    ceramahMessage?: string;
    sholatMessage?: string;
}

export const DEFAULT_RAMADHAN_SETTINGS: RamadhanSettings = {
    isRamadhan: false,
    petugas: {
        penceramah: {},
        imamTarawih: 'Ust. Fulan',
        imamWitir: 'Ust. Fulan',
    },
    keuangan: {
        malamKe: 1,
        tahun: '1447',
        saldoAwal: 0, // Used as INITIAL saldo for Day 1
        penerimaanPria: 0, // Legacy/Current display cache
        penerimaanWanita: 0, // Legacy/Current display cache
        pengeluaran: 0, // Legacy/Current display cache
        records: {},
    },
    takjilSchedule: {},
    // Removed `slideDurations` and `slideEnabled`
    tarawihDuration: 15, // Default 15 minutes
    ceramahDuration: 15, // Default 15 minutes
    sholatTarawihDuration: 45, // Default 45 minutes
    totalRepeat: 2,
    isLaporanAkhir: false,
    ceramahMessage: 'Harap Tenang dan Menyimak Ceramah',
    sholatMessage: 'Khusyuk dalam Melaksanakan Sholat',
    sirine: {
        enabled: false,
        repeatCount: 3,
        triggers: {
            berbuka: true,
            sahur: true,
            sahurHour: 3,
            sahurMinute: 0,
            imsak: true,
        },
    },
};

// ==================== IDUL FITRI TYPES ====================

/**
 * Time Slot for Idul Fitri/Adha display
 */
export interface TimeSlot {
    id: string;
    startHour: number;
    startMinute: number;
    endHour: number;
    endMinute: number;
    enabled: boolean;
}

/**
 * Idul Fitri Mode Settings
 */
export interface IdulFitriSettings {
    enabled: boolean;
    timeSlots: TimeSlot[];  // Multiple time slots instead of single time range
    sholatIdulFitriDuration: number; // Minutes for Sholat Idul Fitri countdown
    khutbahIdulFitriDuration: number; // Minutes for Khutbah Idul Fitri countdown
    petugas: {
        imam: string;
        khotib: string;
    };
    sholatMessage?: string;
    khutbahMessage?: string;
    date: string;
    hijriYear: string;
    // Removed `slideDurations` and `slideEnabled`
}

export interface QurbanGroup {
    id: string;
    animalType: 'Sapi' | 'Kambing';
    groupName: string;
    members: string[];
}

/**
 * Idul Adha Mode Settings
 */
export interface IdulAdhaSettings {
    enabled: boolean;
    timeSlots: TimeSlot[];  // Multiple time slots instead of single time range
    sholatIdulAdhaDuration: number; // Minutes for Sholat Idul Adha countdown
    khutbahIdulAdhaDuration: number; // Minutes for Khutbah Idul Adha countdown
    petugas: {
        imam: string;
        khotib: string;
    };
    sholatMessage?: string;
    khutbahMessage?: string;
    date: string;       // Gregorian date (YYYY-MM-DD)
    hijriYear: string;  // Hijri year (e.g. 1447)
    // Removed `slideDurations` and `slideEnabled`
    groups: QurbanGroup[];
}

/**
 * Info Qurban Mode Settings
 * Uses qurban groups from Idul Adha settings.
 */
export interface InfoQurbanSettings {
    enabled: boolean;
    timeSlots: TimeSlot[];      // Can have multiple display windows
    slideDuration: number;      // Seconds per qurban group slide
}

/**
 * Rolling / Alternating configuration between Area Slideshow (Layar Utama) & Fullscreen
 */
export interface StateRollingConfig {
    enabled: boolean;
    durationMain: number; // Detik tampil di Layar Utama (Area Slide) sebelum masuk Fullscreen
    repeatCount: number;  // Jumlah siklus putaran slide Fullscreen sebelum kembali ke Layar Utama
}

/**
 * Standby Slideshow Settings
 */
export interface StandbySlideshowSettings {
    enabled: boolean;
    durationMain: number;      // Seconds for main screen
    repeatCount: number;       // How many times to repeat ALL slides before switching back to main screen
    showNextPrayerCard?: boolean; // Tampilkan Card Next Prayer saat mendekati waktu sholat
    nextPrayerThresholdMinutes?: number; // Batas menit sebelum adzan untuk menampilkan card (default 30)
    idulFitriRolling?: StateRollingConfig;
    idulAdhaRolling?: StateRollingConfig;
}

export const DEFAULT_IDUL_FITRI_SETTINGS: IdulFitriSettings = {
    enabled: false,
    timeSlots: [
        { id: '1', startHour: 6, startMinute: 0, endHour: 9, endMinute: 0, enabled: true }
    ],
    sholatIdulFitriDuration: 45,
    khutbahIdulFitriDuration: 30,
    petugas: {
        imam: 'Ust. Fulan',
        khotib: 'Ust. Fulan',
    },
    sholatMessage: 'Gema Idul Fitri - Raih Kemenangan',
    khutbahMessage: 'Menyimak Khutbah Idul Fitri',
    date: new Date().toISOString().split('T')[0],
    hijriYear: '1447'
};

export const DEFAULT_IDUL_ADHA_SETTINGS: IdulAdhaSettings = {
    enabled: false,
    timeSlots: [
        { id: '1', startHour: 6, startMinute: 0, endHour: 9, endMinute: 0, enabled: true }
    ],
    sholatIdulAdhaDuration: 45,
    khutbahIdulAdhaDuration: 30,
    petugas: { imam: 'Ust. Fulan Imam', khotib: 'Ust. Fulan Khotib' },
    sholatMessage: 'Semangat Qurban dan Ketaatan',
    khutbahMessage: 'Menyimak Khutbah Idul Adha',
    date: new Date().toISOString().split('T')[0],
    hijriYear: '1447',
    groups: [],
};

export const DEFAULT_INFO_QURBAN_SETTINGS: InfoQurbanSettings = {
    enabled: false,
    timeSlots: [
        { id: '1', startHour: 6, startMinute: 0, endHour: 9, endMinute: 0, enabled: true }
    ],
    slideDuration: 15,
};

export const DEFAULT_STANDBY_SLIDESHOW_SETTINGS: StandbySlideshowSettings = {
    enabled: true,
    durationMain: 180,
    repeatCount: 1,
    showNextPrayerCard: true,
    nextPrayerThresholdMinutes: 30,
};

// ==================== LIVE MODE TYPES ====================

/**
 * Customizable Presets for Makkah and Madinah Live YouTube stream IDs
 */
export interface LivePresets {
    makkahId: string;       // YouTube Video ID or URL (e.g. Cm1v4bteXbI)
    madinahId: string;      // YouTube Video ID or URL (e.g. 9A1S0xAPVIs)
    makkahHlsUrl?: string;  // Optional HLS (.m3u8) live stream URL for Makkah
    madinahHlsUrl?: string; // Optional HLS (.m3u8) live stream URL for Madinah
}

/**
 * Direct Live Settings (Putar Langsung On-Demand)
 */
export interface DirectLiveSettings {
    enabled: boolean;
    channelType: 'makkah' | 'madinah' | 'custom';
    customId: string;
    customHlsUrl?: string;  // Optional HLS (.m3u8) live stream URL for Custom
    duration: number; // in minutes (0 = manual stop / indefinite)
    startTime?: number; // epoch ms when started
}

/**
 * Mode Live Slot (Jadwal Tayang Terjadwal Otomatis)
 */
export interface LiveModeSlot {
    id: string;
    enabled: boolean;
    channelType?: 'makkah' | 'madinah' | 'custom';
    channelId: string;    // YouTube Video ID, URL, or HLS .m3u8 URL
    hlsUrl?: string;      // Optional dedicated HLS (.m3u8) URL
    channelName: string;  // Display name (e.g., Makkah Live)
    triggerState: 'tartil' | 'sholat'; // Reference state for both start/stop
    targetPrayers: PrayerId[]; // Prayers that trigger this slot
    startOffset: number;  // Minutes BEFORE triggerState starts / AFTER sholat ends
    stopOffset: number;   // Minutes BEFORE triggerState starts / AFTER sholat ends
}

export interface LiveModeSettings {
    featureEnabled?: boolean; // Master toggle for entire Live Streaming feature (defaults true if undefined)
    enabled: boolean; // Toggle for Pola 2 scheduled mode
    presets: LivePresets;
    directLive: DirectLiveSettings;
    slots: LiveModeSlot[];
}

export const PRAYER_IDS: PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const DEFAULT_LIVE_PRESETS: LivePresets = {
    makkahId: 'Cm1v4bteXbI',
    madinahId: '9A1S0xAPVIs',
};

export const DEFAULT_DIRECT_LIVE_SETTINGS: DirectLiveSettings = {
    enabled: false,
    channelType: 'makkah',
    customId: '',
    duration: 30,
    startTime: undefined,
};

export const DEFAULT_LIVE_MODE_SETTINGS: LiveModeSettings = {
    enabled: false,
    presets: DEFAULT_LIVE_PRESETS,
    directLive: DEFAULT_DIRECT_LIVE_SETTINGS,
    slots: [],
};


// ==================== SLIDESHOW TYPES ====================

/**
 * Slide content types
 */
export type SlideType =
    | 'text' | 'image' | 'video' | 'live'
    | 'jumat_petugas' | 'jumat_keuangan'
    | 'idulfitri_petugas'
    | 'iduladha_petugas' | 'iduladha_qurban'
    | 'ramadhan_petugas' | 'ramadhan_keuangan' | 'ramadhan_takjil' | 'ramadhan_jadwal' | 'ramadhan_laporan_akhir'
    | 'online_finance' | 'qr_infaq' | 'qr_finance'
    | 'analog_clock' | 'welcome';

/**
 * Font families - modern & premium
 */
export type FontFamily =
    | 'inter'      // Modern, clean sans-serif
    | 'poppins'    // Geometric, premium
    | 'playfair'   // Elegant serif
    | 'montserrat' // Contemporary, professional
    | 'roboto'     // Material design
    | 'lora'       // Classic serif
    | 'arabic'     // Arabic/Islamic calligraphy
    | 'mono';      // Monospace for technical

export const FONT_FAMILY_CLASSES: Record<FontFamily, string> = {
    inter: 'font-inter',
    poppins: 'font-poppins',
    playfair: 'font-playfair',
    montserrat: 'font-montserrat',
    roboto: 'font-roboto',
    lora: 'font-lora',
    arabic: 'font-arabic',
    mono: 'font-mono',
};

export const FONT_FAMILY_LABELS: Record<FontFamily, string> = {
    inter: 'Inter',
    poppins: 'Poppins',
    playfair: 'Playfair Display',
    montserrat: 'Montserrat',
    roboto: 'Roboto',
    lora: 'Lora',
    arabic: 'Arabic',
    mono: 'Monospace',
};

/**
 * Font size options
 */
export type FontSize = 'base' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl';

export const FONT_SIZE_CLASSES: Record<FontSize, string> = {
    base: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl',
    '2xl': 'text-2xl',
    '3xl': 'text-3xl',
    '4xl': 'text-4xl',
    '5xl': 'text-5xl',
    '6xl': 'text-6xl',
};

/**
 * Text alignment
 */
export type TextAlign = 'left' | 'center' | 'right' | 'justify';

export const TEXT_ALIGN_CLASSES: Record<TextAlign, string> = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
    justify: 'text-justify',
};

/**
 * Text styling options
 */
export interface TextStyle {
    bold: boolean;
    italic: boolean;
    fontSize: FontSize;
    fontColor: string;        // hex color
    fontFamily: FontFamily;
    textAlign: TextAlign;
}

export const DEFAULT_TEXT_STYLE: TextStyle = {
    bold: false,
    italic: false,
    fontSize: '3xl',
    fontColor: '#ffffff',
    fontFamily: 'poppins',
    textAlign: 'center',
}


/**
 * Slide item
 */
export interface Slide {
    id: string;
    type: SlideType;
    title?: string;           // Optional display title (compatible with alGaffar_tv SlideItem)
    content: string;          // text content or file path/name
    duration: number;         // seconds
    enabled: boolean;
    showInFullscreen?: boolean; // Fullscreen standby mode
    showInArea?: boolean;       // Small area slideshow on main screen
    showInRamadhan?: boolean;   // Fullscreen Ramadhan slideshow
    showInIdulFitri?: boolean;  // Fullscreen Idul Fitri slideshow
    showInIdulAdha?: boolean;   // Fullscreen Idul Adha slideshow
    showInJumat?: boolean;      // Fullscreen Jum'at slideshow
    textStyle?: TextStyle;    // only for text slides
    resolution?: { width: number, height: number }; 
}

/**
 * Slideshow settings
 */
export interface SlideSettings {
    autoPlay: boolean;
    defaultDuration: number;  // seconds
    maxVideoResolution: '720p' | '1080p' | '4k' | 'unlimited'; 
    slides: Slide[];
}

export const DEFAULT_SLIDE_SETTINGS: SlideSettings = {
    autoPlay: true,
    defaultDuration: 15,
    maxVideoResolution: '1080p',
    slides: [
        {
            id: 'default-slide-welcome',
            type: 'welcome',
            content: 'SELAMAT DATANG DI\n{{Nama Masjid}}\n{{Alamat Masjid}}\nSELAMA BERADA DI DALAM MASJID\nHARAP TENANG DAN KHIDMAT',
            duration: 15,
            enabled: true,
            showInFullscreen: true,
            showInArea: true,
            showInRamadhan: true,
            showInIdulFitri: true,
            showInIdulAdha: true,
            showInJumat: true,
        },
        {
            id: 'default-slide-analog-clock',
            type: 'analog_clock',
            content: 'Jam Analog Besar',
            duration: 20,
            enabled: true,
            showInFullscreen: true,
            showInArea: true,
            showInRamadhan: true,
            showInIdulFitri: true,
            showInIdulAdha: true,
            showInJumat: true,
        },
    ],
};

// ==================== RUNNING TEXT TYPES ====================

export interface OverlayTextItem {
    id: string;
    content: string;
    enabled: boolean;
    duration?: number; // Duration in seconds to display this item
}

// ==================== MASJID QR TYPES ====================

export interface MasjidQrSettings {
    enabled: boolean;
    link: string;
    label: string;
    bankName?: string;
    nomorRekening?: string;
    atasNama?: string;
}

export const DEFAULT_MASJID_QR_SETTINGS: MasjidQrSettings = {
    enabled: true,
    link: 'https://al-gaffar.com/donasi',
    label: 'Infaq Digital Masjid',
    bankName: '',
    nomorRekening: '',
    atasNama: ''
};

// ==================== INFO COMPONENT TYPES ====================

export interface InfoItem {
    id: string;
    title: string;
    content: string;
    subtitle: string;
    enabled: boolean;
    fontScale?: number;       // Persentase ukuran font konten (60-160, default 100 = otomatis/kondisi saat ini)
}

export interface IslamicEventItem {
    id: string;
    name: string;
    type: 'hijri' | 'gregorian' | 'custom';
    hijriMonth?: number;      // 1 - 12 (Muharram - Dzulhijjah)
    hijriDay?: number;        // 1 - 30
    gregorianDate?: string;   // YYYY-MM-DD
    customSubtitle?: string;  // Free text subtitle when type === 'custom'
    enabled: boolean;
    fontScale?: number;       // Persentase ukuran font konten (60-160, default 100 = otomatis/kondisi saat ini)
}

export const DEFAULT_ISLAMIC_EVENTS: IslamicEventItem[] = [
    { id: 'phbi-1', name: 'Tahun Baru Islam', type: 'hijri', hijriMonth: 1, hijriDay: 1, enabled: true },
    { id: 'phbi-2', name: 'Hari Asyura', type: 'hijri', hijriMonth: 1, hijriDay: 10, enabled: true },
    { id: 'phbi-3', name: 'Maulid Nabi SAW', type: 'hijri', hijriMonth: 3, hijriDay: 12, enabled: true },
    { id: 'phbi-4', name: "Isra Mi'raj", type: 'hijri', hijriMonth: 7, hijriDay: 27, enabled: true },
    { id: 'phbi-5', name: "Nisfu Sya'ban", type: 'hijri', hijriMonth: 8, hijriDay: 15, enabled: true },
    { id: 'phbi-6', name: 'Bulan Ramadhan', type: 'hijri', hijriMonth: 9, hijriDay: 1, enabled: true },
    { id: 'phbi-7', name: "Nuzulul Qur'an", type: 'hijri', hijriMonth: 9, hijriDay: 17, enabled: true },
    { id: 'phbi-8', name: 'Idul Fitri', type: 'hijri', hijriMonth: 10, hijriDay: 1, enabled: true },
    { id: 'phbi-9', name: 'Puasa Arafah', type: 'hijri', hijriMonth: 12, hijriDay: 9, enabled: true },
    { id: 'phbi-10', name: 'Idul Adha', type: 'hijri', hijriMonth: 12, hijriDay: 10, enabled: true },
];

export interface InfoSettings {
    items: InfoItem[];
    islamicEvents?: IslamicEventItem[];
    enableSunnahFasting?: boolean;
    sunnahFastingFontScale?: number; // Persentase ukuran font info puasa sunnah (60-160, default 100)
    lookaheadDays?: number;
}

export const DEFAULT_INFO_SETTINGS: InfoSettings = {
    items: [
        {
            id: '1',
            title: 'INFO KAJIAN',
            content: 'Memahami Makna Shalat',
            subtitle: 'Bakda Maghrib @ Masjid Utama',
            enabled: true,
            fontScale: 100,
        }
    ],
    islamicEvents: DEFAULT_ISLAMIC_EVENTS,
    enableSunnahFasting: true,
    sunnahFastingFontScale: 100,
    lookaheadDays: 60,
};

// ==================== STATE SLIDESHOW & MODULAR HUD ====================

export type CornerPosition =
    | 'top-left'
    | 'top-center'
    | 'top-right'
    | 'bottom-left'
    | 'bottom-center'
    | 'bottom-right';
export type QrPositionMode = 'auto_opposite' | CornerPosition;
export type QrContentId = 'qr_infaq' | 'qr_finance';

export type HudItemId =
    | 'brand'
    | 'date_card'
    | 'clock_card'
    | 'next_prayer'
    | 'prayer_carousel'
    | 'one_slide_prayer_time'
    | 'qr_infaq'
    | 'qr_finance'
    | 'overlay_list';

export type HudShiftDirection = 'horizontal' | 'vertical';

export interface HudItemConfig {
    enabled: boolean;
    position: CornerPosition;
    priority: number; // 1 = tertinggi (tetap di posisi utama), angka lebih besar digeser
    shiftDirection?: HudShiftDirection; // 'horizontal' (kiri/kanan) | 'vertical' (atas/bawah)
}

export type StateHudConfigMap = Record<HudItemId, HudItemConfig>;

export const HUD_ITEM_META: Array<{
    id: HudItemId;
    label: string;
    description: string;
    isFullWidthStrip?: boolean;
}> = [
    { id: 'brand', label: 'Brand', description: 'Logo, Nama & Alamat Masjid (persis sama seperti Layar Utama)' },
    { id: 'date_card', label: 'Card Tanggal', description: 'Tanggal Masehi & Hijriah (tampilan sama seperti Layar Utama)' },
    { id: 'clock_card', label: 'Card Jam', description: 'Card Jam sesuai Gaya Jam yang aktif' },
    { id: 'next_prayer', label: 'Card NextPrayer', description: 'Hitung mundur waktu sholat berikutnya' },
    { id: 'qr_infaq', label: 'QR Infaq', description: 'Kartu QR Code Infaq Masjid' },
    { id: 'qr_finance', label: 'QR Keuangan', description: 'Kartu QR Code Laporan Keuangan Online' },
    { id: 'overlay_list', label: 'List Overlay', description: 'Teks informasi/overlay berputar (tampilan sama seperti Layar Utama)' },
    { id: 'prayer_carousel', label: 'Carousel Prayer Times', description: 'Baris jadwal sholat horizontal penuh (tampilan sama seperti Layar Utama)', isFullWidthStrip: true },
    { id: 'one_slide_prayer_time', label: 'One Slide Prayer Time', description: 'Tampilan 1 kartu jadwal sholat dari 8 waktu bergulir halus dari bawah ke atas' },
];

/** Item HUD yang tersedia di Layar Utama (Area Slide) */
export const AREA_HUD_ITEM_IDS: ReadonlySet<HudItemId> = new Set<HudItemId>([
    'qr_infaq',
    'qr_finance',
    'overlay_list',
]);

export function createDefaultStateHudItems(isFullscreen: boolean): StateHudConfigMap {
    return {
        brand: { enabled: isFullscreen, position: 'top-left', priority: 1, shiftDirection: 'horizontal' },
        date_card: { enabled: isFullscreen, position: 'top-right', priority: 1, shiftDirection: 'horizontal' },
        clock_card: { enabled: isFullscreen, position: 'top-center', priority: 1, shiftDirection: 'horizontal' },
        next_prayer: { enabled: isFullscreen, position: 'bottom-right', priority: 1, shiftDirection: 'horizontal' },
        qr_infaq: { enabled: true, position: 'bottom-right', priority: 2, shiftDirection: 'horizontal' },
        qr_finance: { enabled: false, position: 'bottom-right', priority: 3, shiftDirection: 'horizontal' },
        overlay_list: { enabled: true, position: 'bottom-left', priority: 1, shiftDirection: 'horizontal' },
        prayer_carousel: { enabled: isFullscreen, position: 'bottom-center', priority: 4, shiftDirection: 'vertical' },
        one_slide_prayer_time: { enabled: false, position: 'bottom-center', priority: 1, shiftDirection: 'horizontal' },
    };
}

export interface SlideshowOverlaySettings {
    overlayIds: string[];
    overlayPosition: CornerPosition;
    qrContentIds: QrContentId[];
    qrPositionMode: QrPositionMode;
}

export const DEFAULT_SLIDESHOW_OVERLAY_SETTINGS: SlideshowOverlaySettings = {
    overlayIds: [],
    overlayPosition: 'bottom-left',
    qrContentIds: ['qr_infaq', 'qr_finance'],
    qrPositionMode: 'auto_opposite',
};

export const SLIDESHOW_TARGET_STATES = [
    { key: 'standby', label: 'Standby (Layar Utama)', isFullscreen: false },
    { key: 'standby_slideshow', label: 'Slideshow Fullscreen', isFullscreen: true },
    { key: 'tartil', label: 'Tartil', isFullscreen: true },
    { key: 'tarhim', label: 'Tarhim', isFullscreen: true },
    { key: 'waktu_jumat', label: "Waktu Jum'at", isFullscreen: true },
    { key: 'tarawih', label: 'Tarawih', isFullscreen: true },
    { key: 'idul_fitri', label: 'Idul Fitri', isFullscreen: true },
    { key: 'idul_fitri_standby', label: 'Idul Fitri Standby', isFullscreen: false },
    { key: 'idul_adha', label: 'Idul Adha', isFullscreen: true },
    { key: 'idul_adha_standby', label: 'Idul Adha Standby', isFullscreen: false },
] as const;

export interface SlideshowGroup {
    id: string;
    name: string;
    enabled: boolean;
    slideIds: string[];
    targetStates: string[];
    /** Mode tampilan group yang dikelola di Library ('fullscreen' | 'area') */
    hudMode?: 'fullscreen' | 'area';
    /** Per-HUD granular config (show/hide, 6-position anchor, priority & shift direction) */
    hudItems?: Partial<StateHudConfigMap>;
    /** Selected overlay text item IDs when hudItems.overlay_list.enabled is true */
    overlayIds?: string[];
    // Legacy compatibility fields (auto-synced for backward compatibility & alGaffar_tv backup)
    standbyExtras?: SlideshowOverlaySettings;
    fullscreenExtras?: SlideshowOverlaySettings;
    showIdentitySimple: boolean;
    showDateCard: boolean;
    showClockCard: boolean;
    hudHeaderPosition?: 'top' | 'top-reversed';
    showPrayerCarousel: boolean;
    showNextPrayerCard: boolean;
    nextPrayerPosition?: CornerPosition;
}

export function resolveStateHudConfig(
    group: SlideshowGroup | null | undefined,
    isFullscreen = true
): StateHudConfigMap {
    const defaults = createDefaultStateHudItems(isFullscreen);
    if (!group) return defaults;
    if (group.hudItems) {
        const raw = group.hudItems as Record<string, Partial<HudItemConfig> | undefined>;
        const merged = { ...defaults };
        for (const key of Object.keys(defaults) as HudItemId[]) {
            if (raw[key]) {
                merged[key] = { ...defaults[key], ...raw[key] };
            }
        }
        // Migrate legacy brand_simple config transparently to brand if brand was not saved yet
        if (!raw.brand && raw.brand_simple) {
            merged.brand = { ...defaults.brand, ...raw.brand_simple };
        }
        return merged;
    }
    // Migrate from legacy SlideshowGroup fields transparently
    const extras = isFullscreen ? group.fullscreenExtras : group.standbyExtras;
    const qrWanted = extras?.qrContentIds || [];
    const overlayPos = extras?.overlayPosition || 'bottom-left';
    const qrPos: CornerPosition =
        extras?.qrPositionMode && extras.qrPositionMode !== 'auto_opposite'
            ? extras.qrPositionMode
            : getOppositeHorizontalCorner(overlayPos);

    return {
        brand: { enabled: Boolean(group.showIdentitySimple), position: 'top-left', priority: 1, shiftDirection: 'horizontal' },
        date_card: { enabled: Boolean(group.showDateCard), position: 'top-right', priority: 1, shiftDirection: 'horizontal' },
        clock_card: { enabled: Boolean(group.showClockCard), position: 'top-center', priority: 1, shiftDirection: 'horizontal' },
        next_prayer: { enabled: Boolean(group.showNextPrayerCard), position: group.nextPrayerPosition || 'bottom-right', priority: 1, shiftDirection: 'horizontal' },
        qr_infaq: { enabled: qrWanted.includes('qr_infaq'), position: qrPos, priority: 2, shiftDirection: 'horizontal' },
        qr_finance: { enabled: qrWanted.includes('qr_finance'), position: qrPos, priority: 3, shiftDirection: 'horizontal' },
        overlay_list: { enabled: (extras?.overlayIds?.length || 0) > 0, position: overlayPos, priority: 1, shiftDirection: 'horizontal' },
        prayer_carousel: { enabled: Boolean(group.showPrayerCarousel), position: 'bottom-center', priority: 4, shiftDirection: 'vertical' },
        one_slide_prayer_time: { enabled: false, position: 'bottom-center', priority: 1, shiftDirection: 'horizontal' },
    };
}

export function getOppositeHorizontalCorner(pos: CornerPosition): CornerPosition {
    switch (pos) {
        case 'top-left': return 'top-right';
        case 'top-center': return 'top-right';
        case 'top-right': return 'top-left';
        case 'bottom-right': return 'bottom-left';
        case 'bottom-center': return 'bottom-right';
        case 'bottom-left':
        default:
            return 'bottom-right';
    }
}

/** Key state yang merupakan Layar Utama (Area Slide), selain itu dianggap Fullscreen */
export function isAreaSlideshowStateKey(stateKey: string): boolean {
    return stateKey === 'standby' || stateKey.endsWith('_standby');
}

/** Surface group ('area' | 'fullscreen'): hudMode eksplisit, atau disimpulkan dari targetStates */
export function getSlideshowGroupSurface(group: SlideshowGroup): 'area' | 'fullscreen' {
    if (group.hudMode) return group.hudMode;
    return group.targetStates.some(isAreaSlideshowStateKey) ? 'area' : 'fullscreen';
}

/**
 * Group yang dipanggil oleh sebuah state:
 * - Jika ada 1+ group yang dicentang (targetStates memuat stateKey) -> group-group tersebut (multi-pilih).
 * - Jika tidak ada (Default) -> SEMUA group aktif yang sesuai surface state tersebut.
 */
export function resolveActiveSlideshowGroups(
    groups: SlideshowGroup[] | undefined,
    stateKey: string
): SlideshowGroup[] {
    if (!groups || groups.length === 0) return [];
    const explicit = groups.filter((g) => g.enabled && g.targetStates.includes(stateKey));
    if (explicit.length > 0) return explicit;
    const surface = isAreaSlideshowStateKey(stateKey) ? 'area' : 'fullscreen';
    return groups.filter((g) => g.enabled && getSlideshowGroupSurface(g) === surface);
}

/**
 * Menggabungkan beberapa group menjadi satu group sintetis: slide & overlay digabung
 * berurutan tanpa duplikat, item HUD aktif jika aktif di salah satu group.
 */
export function mergeSlideshowGroups(
    list: SlideshowGroup[],
    stateKey: string
): SlideshowGroup | null {
    if (list.length === 0) return null;
    if (list.length === 1) return list[0];
    const isFullscreen = !isAreaSlideshowStateKey(stateKey);
    const uniq = (arr: string[]) => Array.from(new Set(arr));
    const resolved = list.map((g) => resolveStateHudConfig(g, isFullscreen));
    const hudItems = createDefaultStateHudItems(isFullscreen);
    for (const key of Object.keys(hudItems) as HudItemId[]) {
        const firstEnabled = resolved.find((r) => r[key]?.enabled);
        hudItems[key] = firstEnabled ? firstEnabled[key] : { ...hudItems[key], enabled: false };
    }
    const first = list[0];
    return {
        ...first,
        id: `merged_${stateKey}_${list.map((g) => g.id).join('+')}`,
        name: list.map((g) => g.name).join(' + '),
        enabled: true,
        slideIds: uniq(list.flatMap((g) => g.slideIds)),
        targetStates: [stateKey],
        hudItems,
        overlayIds: uniq(list.flatMap((g) => g.overlayIds || [])),
    };
}

export function resolveActiveSlideshowGroup(
    groups: SlideshowGroup[] | undefined,
    stateKey: string
): SlideshowGroup | null {
    return mergeSlideshowGroups(resolveActiveSlideshowGroups(groups, stateKey), stateKey);
}

/** State fullscreen yang tampilannya dikelola penuh oleh Modular HUD Overlay */
export const HUD_MANAGED_FULLSCREEN_STATES: ReadonlySet<string> = new Set([
    'standby_slideshow',
    'waktu_jumat',
    'tarawih',
    'idul_fitri',
    'idul_adha',
    'info_qurban',
]);

/**
 * Mengembalikan SlideshowGroup aktif untuk state fullscreen yang dikelola HUD.
 * Jika pengguna belum menyimpan kustomisasi untuk state tersebut, mengembalikan
 * konfigurasi HUD default (non-hardcoded) agar konten hardcoded tidak muncul.
 */
export function resolveFullscreenHudGroup(
    groups: SlideshowGroup[] | undefined,
    stateKey: string
): SlideshowGroup | null {
    if (!HUD_MANAGED_FULLSCREEN_STATES.has(stateKey)) {
        return null;
    }
    const lookupKey = stateKey === 'info_qurban' ? 'idul_adha' : stateKey;
    const saved = resolveActiveSlideshowGroup(groups, lookupKey);
    if (saved) return saved;

    return {
        id: `default_hud_${lookupKey}`,
        name: lookupKey,
        enabled: true,
        slideIds: [],
        targetStates: [lookupKey],
        hudItems: createDefaultStateHudItems(true),
        showIdentitySimple: true,
        showDateCard: true,
        showClockCard: true,
        showPrayerCarousel: true,
        showNextPrayerCard: true,
    };
}

/**
 * Mengembalikan daftar SlideshowGroup aktif secara terpisah (tanpa menggabungkan HUD)
 * untuk state fullscreen yang dikelola Modular HUD Overlay.
 */
export function resolveFullscreenHudGroups(
    groups: SlideshowGroup[] | undefined,
    stateKey: string
): SlideshowGroup[] {
    if (!HUD_MANAGED_FULLSCREEN_STATES.has(stateKey)) {
        return [];
    }
    const lookupKey = stateKey === 'info_qurban' ? 'idul_adha' : stateKey;
    const saved = resolveActiveSlideshowGroups(groups, lookupKey);
    if (saved.length > 0) return saved;

    return [
        {
            id: `default_hud_${lookupKey}`,
            name: lookupKey,
            enabled: true,
            slideIds: [],
            targetStates: [lookupKey],
            hudItems: createDefaultStateHudItems(true),
            showIdentitySimple: true,
            showDateCard: true,
            showClockCard: true,
            showPrayerCarousel: true,
            showNextPrayerCard: true,
        },
    ];
}

/**
 * Membangun daftar putar slide per-group sehingga setiap slide tetap terikat pada
 * group pemiliknya (`_ownerGroup`) dan menampilkan HUD & overlay milik group itu sendiri.
 */
export function buildGroupedSlidePlaylist<T extends { id: string }>(
    activeGroups: SlideshowGroup[],
    librarySlides: T[],
    options?: {
        perGroupFilter?: (slide: T) => boolean;
        fallbackFilter?: (slide: T) => boolean;
    }
): Array<{ slide: T; ownerGroup: SlideshowGroup | null }> {
    const perGroupFilter = options?.perGroupFilter ?? (() => true);
    const fallbackFilter = options?.fallbackFilter ?? perGroupFilter;
    const byId = new Map(librarySlides.map((s) => [s.id, s]));
    const hasConfiguredGroupSlides = activeGroups.some((g) => g.slideIds.length > 0);

    if (hasConfiguredGroupSlides) {
        const entries: Array<{ slide: T; ownerGroup: SlideshowGroup | null }> = [];
        for (const grp of activeGroups) {
            const seenInGroup = new Set<string>();
            for (const slideId of grp.slideIds) {
                if (seenInGroup.has(slideId)) continue;
                seenInGroup.add(slideId);
                const slide = byId.get(slideId);
                if (slide && perGroupFilter(slide)) {
                    entries.push({ slide, ownerGroup: grp });
                }
            }
        }
        return entries;
    }

    const fallbackOwner = activeGroups[0] ?? null;
    return librarySlides
        .filter(fallbackFilter)
        .map((slide) => ({ slide, ownerGroup: fallbackOwner }));
}

// ==================== MAIN APP STATE ====================

/**
 * Full app state machine settings
 */
export interface CustomAudioSchedule {
    id: string;
    enabled: boolean;
    type: 'weekly' | 'once';
    hour: number;
    minute: number;
    days: number[];
    date?: string;
    selectedFile: string;
    duration: number;
}

export interface IqomahHadithItem {
    id: string;
    translation: string;
    source: string;
    enabled?: boolean;
}

export const DEFAULT_ADZAN_HADITHS: IqomahHadithItem[] = [
    {
        id: '1',
        translation: '“Barangsiapa ketika mendengar adzan mengucapkan doa setelah adzan, maka ia berhak mendapatkan syafa\'atku pada hari kiamat.”',
        source: 'HR. Bukhari',
        enabled: true,
    },
    {
        id: '2',
        translation: '“Apabila kalian mendengar muadzin, maka ucapkanlah seperti apa yang diucapkan muadzin, kemudian bershalawatlah kepadaku.”',
        source: 'HR. Muslim',
        enabled: true,
    },
    {
        id: '3',
        translation: '“Jika panggilan sholat (adzan) dikumandangkan, maka setan akan lari terbirit-birit hingga tidak mendengar adzan.”',
        source: 'HR. Bukhari & Muslim',
        enabled: true,
    },
    {
        id: '4',
        translation: '“Sesungguhnya para muadzin adalah orang-orang yang paling mulia dan paling panjang lehernya pada hari kiamat.”',
        source: 'HR. Muslim',
        enabled: true,
    },
];

export const DEFAULT_IQOMAH_HADITHS: IqomahHadithItem[] = [
    {
        id: '1',
        translation: '“Doa di antara adzan dan iqomah tidak akan ditolak.”',
        source: 'HR. Abu Dawud & Tirmidzi',
        enabled: true,
    },
    {
        id: '2',
        translation: '“Salah seorang di antara kalian senantiasa dianggap berada dalam sholat selama ia menunggu sholat.”',
        source: 'HR. Bukhari & Muslim',
        enabled: true,
    },
    {
        id: '3',
        translation: '“Luruskanlah shaf-shaf kalian, karena sesungguhnya meluruskan shaf termasuk kesempurnaan shalat.”',
        source: 'HR. Bukhari & Muslim',
        enabled: true,
    },
    {
        id: '4',
        translation: '“Luruskanlah shaf, sejajarkanlah bahu-bahu kalian, dan tutuplah celah-celah yang kosong.”',
        source: 'HR. Abu Dawud',
        enabled: true,
    },
];

export interface AppStateSettings {
    prayerSettings: Record<PrayerId, PrayerStateSettings>;
    adzanHadiths?: IqomahHadithItem[];
    iqomahHadiths?: IqomahHadithItem[];
    screensaver: ScreensaverSettings;
    jumat: JumatSettings;
    brand: BrandSettings;
    overlayText: string;
    overlayTextList?: OverlayTextItem[];
    overlayPosition?: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';
    overlayTextSpeed: number;
    overlayVisibleDuration: number;
    overlayHiddenDuration: number;
    globalVolume: number;
    audioEngine: 'backend' | 'browser';
    scaleMode?: 'contain' | 'stretch' | 'cover';
    slides: SlideSettings;
    slideshowGroups?: SlideshowGroup[];
    info: InfoSettings;
    media: {
        tartilMediaType?: 'image' | 'video';
        tarhimMediaType?: 'image' | 'video';
        tartilVideo?: string;
        tarhimVideo?: string;
        tartilImage?: string;
        tarhimImage?: string;
        tartilImages?: string[];
        tarhimImages?: string[];
        tartilSlideInterval?: number; // detik per slide (default 12)
        tarhimSlideInterval?: number; // detik per slide (default 12)
        doaAdzanImage?: string;       // Custom image for Do'a setelah adzan
        doaAdzanDuration?: number;    // Durasi detik (default 45, 30-60)
        doaAdzanEnabled?: boolean;    // Toggle aktif/nonaktif (default true)
        khutbahJumatImage?: string;
        khutbahIdulFitriImage?: string;
        khutbahIdulAdhaImage?: string;
        ceramahTarawihImage?: string;
        sholat5WaktuImage?: string;
        sholatJumatImage?: string;
        sholatIdulFitriImage?: string;
        sholatIdulAdhaImage?: string;
        sholatTarawihWitirImage?: string;
    };
    prayerTimeScrollInterval: number;
    switches: SwitchSettings;
    ramadhan: RamadhanSettings;
    idulFitri: IdulFitriSettings;
    idulAdha: IdulAdhaSettings;
    infoQurban: InfoQurbanSettings;
    standbySlideshow: StandbySlideshowSettings;
    liveMode: LiveModeSettings;
    activeLiveVideoId?: string | null;
    customAudio: {
        live: {
            enabled: boolean;
            selectedFile: string | null;
            duration: number;
            startTime?: number;
        };
        schedules: CustomAudioSchedule[];
    };
    masjidQr: MasjidQrSettings;
    clockStyle: 'classic' | 'golden' | 'glass' | 'wood' | 'neon' | 'segmented' | 'emerald' | 'monochrome';
    onlineFinance: OnlineFinanceSettings;
    performanceMode?: boolean; // When true, disables heavy blurs, particle loops, and backdrop filters
    virtualKeyboardMode?: 'auto' | 'enabled' | 'disabled'; // Parity with alGaffar_tv: on-screen virtual keyboard mode
    prayerTogglesDefaultDisabled?: boolean; // One-time flag ensuring prayer audio toggles are migrated to false
    standbySlideshowV2?: boolean;
    defaultSlidesV2?: boolean;
    defaultSlidesV3?: boolean;
    defaultSlidesV4?: boolean;
    defaultSlidesV5?: boolean;
    onlineFinanceDefaultV1?: boolean;
}

export const DEFAULT_APP_STATE_SETTINGS: AppStateSettings = {
    standbySlideshowV2: true,
    defaultSlidesV2: true,
    defaultSlidesV3: true,
    defaultSlidesV4: true,
    defaultSlidesV5: true,
    onlineFinanceDefaultV1: true,
    prayerSettings: DEFAULT_PRAYER_STATE_SETTINGS,
    adzanHadiths: DEFAULT_ADZAN_HADITHS,
    iqomahHadiths: DEFAULT_IQOMAH_HADITHS,
    jumat: DEFAULT_JUMAT_SETTINGS,
    screensaver: DEFAULT_SCREENSAVER_SETTINGS,
    brand: DEFAULT_BRAND_SETTINGS,
    overlayText: "Selamat Datang di Masjid Babul Gaffar - Mohon Luruskan dan Rapatkan Shaf",
    overlayTextList: [
        { id: '1', content: 'Selamat Datang di Masjid Babul Gaffar', enabled: true, duration: 5 },
        { id: '2', content: 'Mohon Luruskan dan Rapatkan Shaf', enabled: true, duration: 5 }
    ],
    overlayTextSpeed: 5, // Level 5
    overlayVisibleDuration: 60, // 60 Seconds
    overlayHiddenDuration: 30,  // 30 Seconds
    globalVolume: 1.0,   // Standard full volume
    audioEngine: 'backend', // 'backend' for Desktop (Rust rodio), 'browser' for Android (HTML5)
    scaleMode: 'stretch',
    slides: DEFAULT_SLIDE_SETTINGS,
    info: DEFAULT_INFO_SETTINGS,
    media: {
        tartilMediaType: 'image',
        tarhimMediaType: 'image',
        tartilImages: [],
        tarhimImages: [],
        tartilSlideInterval: 12,
        tarhimSlideInterval: 12,
        doaAdzanDuration: 45,
        doaAdzanEnabled: true,
    },
    prayerTimeScrollInterval: 3,
    switches: DEFAULT_SWITCH_SETTINGS,
    ramadhan: DEFAULT_RAMADHAN_SETTINGS,
    idulFitri: DEFAULT_IDUL_FITRI_SETTINGS,
    idulAdha: DEFAULT_IDUL_ADHA_SETTINGS,
    infoQurban: DEFAULT_INFO_QURBAN_SETTINGS,
    standbySlideshow: DEFAULT_STANDBY_SLIDESHOW_SETTINGS,
    liveMode: DEFAULT_LIVE_MODE_SETTINGS,
    activeLiveVideoId: null,
    customAudio: {
        live: {
            enabled: false,
            selectedFile: null,
            duration: 5,
        },
        schedules: [],
    },
    masjidQr: DEFAULT_MASJID_QR_SETTINGS,
    clockStyle: 'classic',
    onlineFinance: DEFAULT_ONLINE_FINANCE_SETTINGS,
    performanceMode: true, // Default enabled for lightweight, fast 24/7 TV/Box operation
    virtualKeyboardMode: 'auto', // "auto" | "enabled" | "disabled" (alGaffar_tv parity)
    prayerTogglesDefaultDisabled: true,
};

/**
 * Current state context value
 */
export interface AppStateContextValue {
    currentState: AppState;
    currentPrayer: PrayerId | null;
    countdown: number;              // Seconds remaining for current state
    audioPlaying: boolean;
    activeSlideType: SlideType | null;
    settings: AppStateSettings;
    // Actions
    setSettings: (update: AppStateSettings | ((prev: AppStateSettings) => AppStateSettings)) => void;
    updateSettings: (update: AppStateSettings | ((prev: AppStateSettings) => AppStateSettings)) => void; // Alias for setSettings
    setCurrentState: (state: AppState) => void;
    setActiveSlideType: (type: SlideType | null) => void;
    setAudioPlaying: (playing: boolean) => void;
    forceState: (state: AppState, prayer?: PrayerId) => void; // For testing/debug
    handleAudioEnd: (audioType: 'tartil' | 'tarhim' | 'adzan') => void;
}

/**
 * Asset paths in App Data Directory
 */
export const ASSET_PATHS = {
    audio: {
        tartil: (prayerId: PrayerId) => `audio/tartil/${prayerId}.mp3`,
        tarhim: (prayerId: PrayerId) => `audio/tarhim/${prayerId}.mp3`,
        adzan: (prayerId: PrayerId) => `audio/adzan/${prayerId}.mp3`,
        adzanDefault: 'audio/adzan/default.mp3',
    },
    images: {
        tartil: (prayerId: PrayerId) => `images/tartil/${prayerId}.jpg`,
        tarhim: (prayerId: PrayerId) => `images/tarhim/${prayerId}.jpg`,
        slides: 'images/slides/',
        screensaver: 'images/screensaver/',
    },
};
