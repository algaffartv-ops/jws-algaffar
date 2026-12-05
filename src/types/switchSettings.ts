export interface SwitchSchedule {
    onOffset: number | null;  // minutes before prayer (positive)
    offOffset: number | null; // minutes after prayer (positive)
}

export type SwitchId = 'lampu_dalam' | 'lampu_luar' | 'ac_1' | 'ac_2' | 'ac_3' | 'audio_luar' | 'audio_dalam' | 'saklar_8';

export interface SwitchConfig {
    id: SwitchId;
    label: string;
    pin: number;
    enabled: boolean;
    // For prayer timed switches
    schedules: {
        fajr: SwitchSchedule;
        dhuhr: SwitchSchedule;
        asr: SwitchSchedule;
        maghrib: SwitchSchedule;
        isha: SwitchSchedule;
    };
    // For state based switches (Audio Luar/Dalam)
    triggerType: 'prayer' | 'state';
    onState?: {
        state: string;
        offset: number; // minutes before/after state
    };
    offState?: {
        state: string;
        offset: number; // minutes before/after state
    };
}

export type BoardProfile = 'esp32' | 'wemos_d1' | 'usb_relay';

export const BOARD_PROFILES: ReadonlyArray<{
    id: BoardProfile;
    label: string;
    channels: number;
    description: string;
}> = [
    { id: 'esp32', label: 'ESP32 (8 Channel)', channels: 8, description: 'Board relay WiFi / USB Serial 8 channel (PIN 1–8)' },
    { id: 'wemos_d1', label: 'Wemos (4 Channel)', channels: 4, description: 'Board relay WiFi / USB Serial 4 channel (PIN 1–4)' },
    { id: 'usb_relay', label: 'USB HID (2 Channel)', channels: 2, description: 'Modul USB Relay HID Plug & Play 2 channel (PIN 1–2)' },
];

export function normalizeBoardProfile(profile?: string | null): BoardProfile {
    switch (profile?.trim().toLowerCase()) {
        case 'usb_relay':
        case 'usb_relay_1':
        case 'usb_relay_2':
        case 'usb_hid':
            return 'usb_relay';
        case 'wemos_d1':
        case 'wemos_4':
        case 'wemos_2':
        case 'wemos':
            return 'wemos_d1';
        default:
            return 'esp32';
    }
}

export function getMaxRelayPins(profile?: string | null): number {
    switch (normalizeBoardProfile(profile)) {
        case 'usb_relay':
            return 2;
        case 'wemos_d1':
            return 4;
        default:
            return 8;
    }
}

export interface SwitchSettings {
    enabled?: boolean; // Master toggle for entire Hardware Saklar feature (defaults true if undefined)
    boardProfile?: BoardProfile;
    relayMode: 'serial' | 'wifi';
    relayIp: string;
    usbPort: string;
    baudRate: number;
    switches: SwitchConfig[];
}

const emptySchedule = (): SwitchSchedule => ({ onOffset: null, offOffset: null });

export const DEFAULT_SWITCH_SETTINGS: SwitchSettings = {
    enabled: true,
    boardProfile: 'esp32',
    relayMode: 'serial',
    relayIp: '192.168.1.50',
    usbPort: '/dev/ttyUSB0',
    baudRate: 9600,
    switches: [
        {
            id: 'lampu_dalam', label: 'LAMPU DALAM', pin: 1, enabled: true, triggerType: 'prayer',
            schedules: {
                fajr: { onOffset: 30, offOffset: 60 },
                dhuhr: emptySchedule(),
                asr: emptySchedule(),
                maghrib: { onOffset: 30, offOffset: null },
                isha: { onOffset: null, offOffset: 60 },
            }
        },
        {
            id: 'lampu_luar', label: 'LAMPU LUAR', pin: 2, enabled: true, triggerType: 'prayer',
            schedules: {
                fajr: { onOffset: null, offOffset: 60 },
                dhuhr: emptySchedule(),
                asr: emptySchedule(),
                maghrib: { onOffset: 30, offOffset: null },
                isha: emptySchedule(),
            }
        },
        {
            id: 'ac_1', label: 'AC SATU', pin: 3, enabled: true, triggerType: 'prayer',
            schedules: {
                fajr: { onOffset: 60, offOffset: 30 },
                dhuhr: { onOffset: 90, offOffset: 60 },
                asr: { onOffset: 60, offOffset: 45 },
                maghrib: { onOffset: 60, offOffset: null },
                isha: { onOffset: null, offOffset: 45 },
            }
        },
        {
            id: 'ac_2', label: 'AC DUA', pin: 4, enabled: true, triggerType: 'prayer',
            schedules: {
                fajr: { onOffset: 60, offOffset: 30 },
                dhuhr: { onOffset: 90, offOffset: 60 },
                asr: { onOffset: 60, offOffset: 45 },
                maghrib: { onOffset: 60, offOffset: null },
                isha: { onOffset: null, offOffset: 45 },
            }
        },
        {
            id: 'ac_3', label: 'AC TIGA', pin: 5, enabled: true, triggerType: 'prayer',
            schedules: {
                fajr: { onOffset: 60, offOffset: 30 },
                dhuhr: { onOffset: 90, offOffset: 60 },
                asr: { onOffset: 60, offOffset: 45 },
                maghrib: { onOffset: 60, offOffset: null },
                isha: { onOffset: null, offOffset: 45 },
            }
        },
        {
            id: 'audio_luar', label: 'AUDIO LUAR', pin: 6, enabled: true, triggerType: 'state',
            schedules: { fajr: emptySchedule(), dhuhr: emptySchedule(), asr: emptySchedule(), maghrib: emptySchedule(), isha: emptySchedule() },
            onState: { state: 'tartil', offset: -1 },
            offState: { state: 'pelaksanaan_sholat', offset: 5 },
        },
        {
            id: 'audio_dalam', label: 'AUDIO DALAM', pin: 7, enabled: true, triggerType: 'state',
            schedules: { fajr: emptySchedule(), dhuhr: emptySchedule(), asr: emptySchedule(), maghrib: emptySchedule(), isha: emptySchedule() },
            onState: { state: 'pelaksanaan_sholat', offset: -1 },
            offState: { state: 'pelaksanaan_sholat', offset: 5 },
        },
        {
            id: 'saklar_8', label: 'SAKLAR 8', pin: 8, enabled: false, triggerType: 'prayer',
            schedules: {
                fajr: emptySchedule(), dhuhr: emptySchedule(), asr: emptySchedule(), maghrib: emptySchedule(), isha: emptySchedule(),
            }
        }
    ]
};
