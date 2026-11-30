import {
    Home,
    QrCode,
    Wallet,
    BookOpen,
    MapPin,
    Clock,
    Volume2,
    Play,
    Palette,
    Info,
    Presentation,
    Monitor,
    Star,
    Calendar,
    Moon,
    Power,
    Radio,
    Zap,
    Wrench,
    Wifi,
    Shield,
    Download,
    Terminal,
    LucideIcon,
} from 'lucide-react';
import { SettingsTab } from '../../types/authTypes';

export type UnifiedSubTabId =
    | 'brand'
    | 'masjidQr'
    | 'onlineFinance'
    | 'prayerLocation'
    | 'prayerStages'
    | 'audio'
    | 'customAudio'
    | 'visualStyle'
    | 'overlayInfo'
    | 'slides'
    | 'mediaStandby'
    | 'jumatRamadhan'
    | 'hariRayaQurban'
    | 'live'
    | 'screensaver'
    | 'switches'
    | 'network'
    | 'accessInput'
    | 'backupUpdate'
    | 'logsDevice';

export interface SettingsSubTabSpec {
    id: UnifiedSubTabId;
    label: string;
    subtitle: string;
    icon: LucideIcon;
    requiredPermission: SettingsTab;
}

export interface SettingsCategorySpec {
    id: string;
    label: string;
    description: string;
    icon: LucideIcon;
    accentClass: string;
    tabs: SettingsSubTabSpec[];
}

/**
 * Unified Two-Pane Master-Detail navigation tree (7 categories, 20 sub-tabs)
 * aligned 1:1 with SettingsNavigationModel.kt in alGaffar_tv and Remote PWA v2.
 */
export const SETTINGS_MENU_TREE: SettingsCategorySpec[] = [
    {
        id: 'masjid',
        label: 'Masjid',
        description: 'Identitas masjid, logo, QR infaq & kas online',
        icon: Home,
        accentClass: 'text-emerald-400',
        tabs: [
            {
                id: 'brand',
                label: 'Identitas & Logo',
                subtitle: 'Nama masjid, alamat, telepon, font header, dan logo resmi',
                icon: Home,
                requiredPermission: 'brand',
            },
            {
                id: 'masjidQr',
                label: 'QR Infaq Digital',
                subtitle: 'Payload QRIS infaq, banner melayang, dan info rekening',
                icon: QrCode,
                requiredPermission: 'masjidQr',
            },
            {
                id: 'onlineFinance',
                label: 'Keuangan Online',
                subtitle: 'Sinkronisasi Google Sheets CSV/JSON & QR laporan kas',
                icon: Wallet,
                requiredPermission: 'onlineFinance',
            },
        ],
    },
    {
        id: 'sholat',
        label: 'Sholat',
        description: 'Lokasi 514 kota offline, hisab & tahapan 5 waktu',
        icon: BookOpen,
        accentClass: 'text-sky-400',
        tabs: [
            {
                id: 'prayerLocation',
                label: 'Lokasi & Hisab',
                subtitle: 'Database 514 kota Indonesia offline, koordinat, metode hisab & koreksi',
                icon: MapPin,
                requiredPermission: 'prayer',
            },
            {
                id: 'prayerStages',
                label: 'Tahapan Sholat',
                subtitle: 'Durasi Tartil, Tarhim, Adzan, Iqomah, Sholat & petugas per waktu',
                icon: Clock,
                requiredPermission: 'prayer',
            },
        ],
    },
    {
        id: 'audio',
        label: 'Audio',
        description: 'Volume master rodio, paket audio 1-klik & murattal',
        icon: Volume2,
        accentClass: 'text-indigo-400',
        tabs: [
            {
                id: 'audio',
                label: 'Audio Sholat',
                subtitle: 'Volume master Rust rodio, paket audio CDN 1-klik & slot audio per sholat',
                icon: Volume2,
                requiredPermission: 'audio',
            },
            {
                id: 'customAudio',
                label: 'Audio Kustom',
                subtitle: 'Perpustakaan audio kustom, siaran langsung & jadwal rutin',
                icon: Play,
                requiredPermission: 'customAudio',
            },
        ],
    },
    {
        id: 'tampilan',
        label: 'Tampilan',
        description: '17 tema, 3 tata letak, 9 jam artistik, info & media',
        icon: Palette,
        accentClass: 'text-purple-400',
        tabs: [
            {
                id: 'visualStyle',
                label: 'Tema, Layout & Jam',
                subtitle: '17 tema warna, 3 tata letak, rotasi otomatis & 9 gaya jam (termasuk Analog)',
                icon: Palette,
                requiredPermission: 'themes',
            },
            {
                id: 'overlayInfo',
                label: 'Overlay & Info/PHBI',
                subtitle: 'Running text melayang, kartu informasi kegiatan & agenda PHBI',
                icon: Info,
                requiredPermission: 'info',
            },
            {
                id: 'slides',
                label: 'Slideshow Info',
                subtitle: 'Kelola grup slideshow, poster, video, slide teks & slide sistem',
                icon: Presentation,
                requiredPermission: 'slides',
            },
            {
                id: 'mediaStandby',
                label: 'Media & Standby',
                subtitle: 'Mode fullscreen standby, latar layar ibadah & paket gambar 1-klik',
                icon: Monitor,
                requiredPermission: 'media',
            },
        ],
    },
    {
        id: 'acara',
        label: 'Acara',
        description: "Jum'at, Ramadhan, Ta'jil, Idul Fitri, Adha & Qurban",
        icon: Star,
        accentClass: 'text-amber-400',
        tabs: [
            {
                id: 'jumatRamadhan',
                label: "Jum'at & Ramadhan",
                subtitle: "Petugas & kas Jum'at, jadwal Tarawih, Ta'jil Excel & sirine Ramadhan",
                icon: Calendar,
                requiredPermission: 'jumat',
            },
            {
                id: 'hariRayaQurban',
                label: 'Idul Fitri & Adha',
                subtitle: 'Jadwal & petugas Hari Raya serta informasi kelompok Qurban',
                icon: Moon,
                requiredPermission: 'idulFitri',
            },
        ],
    },
    {
        id: 'perangkat',
        label: 'Perangkat',
        description: 'Live streaming, screensaver & saklar relay USB/WiFi',
        icon: Power,
        accentClass: 'text-orange-400',
        tabs: [
            {
                id: 'live',
                label: 'Live Streaming',
                subtitle: 'Makkah Live, Madinah Live & siaran kustom YouTube',
                icon: Radio,
                requiredPermission: 'live',
            },
            {
                id: 'screensaver',
                label: 'State & Screensaver',
                subtitle: 'Mode malam anti burn-in & pengaturan perilaku state machine',
                icon: Monitor,
                requiredPermission: 'state',
            },
            {
                id: 'switches',
                label: 'Hardware Saklar',
                subtitle: 'Otomasi saklar relay WiFi HTTP & USB Serial (Linux/Windows/macOS)',
                icon: Zap,
                requiredPermission: 'switches',
            },
        ],
    },
    {
        id: 'sistem',
        label: 'Sistem',
        description: 'Remote PWA 1421, akses PIN, backup ZIP & log',
        icon: Wrench,
        accentClass: 'text-teal-400',
        tabs: [
            {
                id: 'network',
                label: 'Remote & Jaringan',
                subtitle: 'QR Pairing Remote PWA (Port 1421) & token akses keamanan',
                icon: Wifi,
                requiredPermission: 'network',
            },
            {
                id: 'accessInput',
                label: 'Akses & PIN Recovery',
                subtitle: 'Kelola akun admin/PIN, proteksi lockout & pemulihan PIN offline',
                icon: Shield,
                requiredPermission: 'userManagement',
            },
            {
                id: 'backupUpdate',
                label: 'Backup & Restore ZIP',
                subtitle: 'Export/Import arsip ZIP kompatibel silang Desktop ↔ Android TV',
                icon: Download,
                requiredPermission: 'backup',
            },
            {
                id: 'logsDevice',
                label: 'Log & Bantuan',
                subtitle: 'Log aktivitas real-time & panduan tombol keyboard/remote',
                icon: Terminal,
                requiredPermission: 'logs',
            },
        ],
    },
];
