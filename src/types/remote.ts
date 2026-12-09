/**
 * Remote Command Types
 * Type definitions for remote control commands
 */

export type RemoteCommandAction =
    | 'test_adzan'
    | 'screensaver'
    | 'stop'
    | 'refresh'
    | 'next_theme'
    | 'next_layout'
    | 'next_clock_style'
    | 'toggle_mode'
    | 'set_live_source'
    | 'set_audio_engine'
    | 'toggle_prayer_setting'
    | 'update_identity'
    | 'add_info'
    | 'clear_info'
    | 'add_overlay_text'
    | 'clear_overlay_text'
    | 'update_overlay_speed'
    | 'update_iqomah'
    | 'nav_up'
    | 'nav_down'
    | 'nav_left'
    | 'nav_right'
    | 'nav_enter'
    | 'nav_back'
    | 'update_volume'
    | 'play_live'
    | 'stop_live'
    | 'play_custom_audio'
    | 'play_slideshow'
    | 'play_jumat'
    | 'play_ramadhan'
    | 'play_idul_fitri'
    | 'play_idul_adha'
    | 'play_infaq'
    | 'play_finance_qr'
    | 'play_online_finance'
    | 'open_settings'
    | 'reboot'
    | 'shutdown'
    | 'update_masjid_qr'
    | 'update_online_finance'
    | 'update_prayer_calculation'
    | 'update_prayer_corrections'
    | 'update_screensaver'
    | 'toggle_low_power_mode'
    | 'set_auto_theme'
    | 'set_theme'
    | 'set_auto_layout'
    | 'set_layout'
    | 'set_scale_mode'
    | 'set_carousel_interval'
    | 'set_clock_style'
    | 'set_global_cycle_duration'
    | 'set_fullscreen_standby'
    | 'update_jumat'
    | 'update_ramadhan'
    | 'update_idul_fitri'
    | 'update_idul_adha'
    | 'toggle_switch'
    | 'toggle_switch_master'
    | 'toggle_switch_channel'
    | 'update_switch_config'
    | 'update_switch_channel'
    | 'test_switch'
    | 'test_switch_pin'
    | 'test_beep'
    | 'simulate_state'
    | 'play_info_qurban'
    | 'save_live_presets'
    | 'update_live_presets'
    | 'update_prayer_iqomah'
    | 'update_prayer_stage'
    | 'update_prayer_config'
    | 'update_standby_slideshow'
    | 'update_jumat_stage'
    | 'update_jumat_petugas'
    | 'update_ramadhan_night'
    | 'update_info_qurban'
    | 'clear_logs'
    | 'cleanup_orphan_media'
    | (string & {});

import { PrayerId } from './appState';

export interface RemoteCommandPayload {
    action: RemoteCommandAction;
    name?: string;
    address?: string;
    title?: string;
    content?: string;
    subtitle?: string;
    text?: string;
    speed?: number;
    duration?: number;
    mode?: 'jumat' | 'ramadhan' | 'idul_fitri' | 'idul_adha' | 'slideshow';
    videoId?: string;
    prayer?: PrayerId;
    setting?: 'isTartil' | 'isTarhim' | 'isAdzan';
    engine?: 'backend' | 'browser';
    volume?: number;
    dx?: number;
    dy?: number;
    button?: 'left' | 'right';
    deltaY?: number;
    [key: string]: any;
}

export type RemoteCommandEvent = RemoteCommandPayload;
