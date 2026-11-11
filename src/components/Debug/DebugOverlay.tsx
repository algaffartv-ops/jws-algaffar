/**
 * Debug Overlay Component
 * Shows state machine status on screen for debugging on device
 */

import { useState } from 'react';
import { useAppState } from '../../contexts/AppStateContext';
import { usePrayerTime } from '../../contexts/PrayerTimeContext';
import { Bug, X, ChevronUp, ChevronDown } from 'lucide-react';

const DebugOverlay = () => {
    const [isOpen, setIsOpen] = useState(true);
    const [isExpanded, setIsExpanded] = useState(false);
    const { currentState, currentPrayer, countdown, settings } = useAppState();
    const { now, prayerItems, nextPrayer } = usePrayerTime();

    // Format countdown
    const formatCountdown = (seconds: number) => {
        const mins = Math.floor(Math.abs(seconds) / 60);
        const secs = Math.abs(seconds) % 60;
        const sign = seconds < 0 ? '-' : '';
        return `${sign}${mins}:${secs.toString().padStart(2, '0')}`;
    };

    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-4 right-4 z-[60] p-3 bg-purple-600 rounded-full shadow-lg"
            >
                <Bug className="w-5 h-5 text-white" />
            </button>
        );
    }

    return (
        <div className="fixed bottom-4 right-4 z-[60] bg-black/90 text-white p-3 rounded-xl text-xs font-mono max-w-[280px] shadow-xl border border-purple-500/50">
            {/* Header */}
            <div className="flex items-center justify-between mb-2 pb-2 border-b border-white/20">
                <div className="flex items-center gap-2">
                    <Bug className="w-4 h-4 text-purple-400" />
                    <span className="font-bold text-purple-400">Debug</span>
                </div>
                <div className="flex gap-1">
                    <button onClick={() => setIsExpanded(!isExpanded)} className="p-1 hover:bg-white/10 rounded">
                        {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                    </button>
                    <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-white/10 rounded">
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Main Info */}
            <div className="space-y-1">
                <div className="flex justify-between">
                    <span className="text-gray-400">State:</span>
                    <span className={`font-bold ${currentState === 'standby' ? 'text-green-400' :
                        currentState === 'screensaver' ? 'text-blue-400' :
                            'text-yellow-400'
                        }`}>
                        {currentState}
                    </span>
                </div>
                <div className="flex justify-between">
                    <span className="text-gray-400">Prayer:</span>
                    <span className="text-cyan-400">{currentPrayer || '-'}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-gray-400">Countdown:</span>
                    <span className="text-orange-400">{formatCountdown(countdown)}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-gray-400">Now:</span>
                    <span>{now.toLocaleTimeString('id-ID')}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-gray-400">Next:</span>
                    <span className="text-emerald-400">
                        {nextPrayer ? `${nextPrayer.name} ${nextPrayer.time.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}` : '-'}
                    </span>
                </div>
            </div>

            {/* Expanded Info */}
            {isExpanded && (
                <div className="mt-2 pt-2 border-t border-white/20 space-y-2">
                    {/* Prayer Times */}
                    <div>
                        <p className="text-gray-400 mb-1">Prayer Times ({prayerItems.length}):</p>
                        <div className="max-h-32 overflow-y-auto space-y-0.5">
                            {prayerItems.map(p => (
                                <div key={p.id} className={`flex justify-between ${p.id === currentPrayer ? 'text-yellow-400' : 'text-gray-300'}`}>
                                    <span>{p.id}</span>
                                    <span>{p.time?.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) || '-'}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Settings */}
                    {currentPrayer && settings.prayerSettings[currentPrayer] && (
                        <div>
                            <p className="text-gray-400 mb-1">Settings ({currentPrayer}):</p>
                            <div className="text-gray-300 space-y-0.5">
                                <div className="flex justify-between">
                                    <span>tartil:</span>
                                    <span>{settings.prayerSettings[currentPrayer].tartilDuration}m</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>iqomah:</span>
                                    <span>{settings.prayerSettings[currentPrayer].iqomahDuration}m</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>sholat:</span>
                                    <span>{settings.prayerSettings[currentPrayer].sholatDuration}m</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>isAdzan:</span>
                                    <span>{settings.prayerSettings[currentPrayer].isAdzan ? '✓' : '✗'}</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Screensaver */}
                    <div>
                        <p className="text-gray-400 mb-1">Screensaver:</p>
                        <div className="text-gray-300">
                            <span>{settings.screensaver.enabled ? '✓' : '✗'} </span>
                            <span>{settings.screensaver.startHour}:{settings.screensaver.startMinute.toString().padStart(2, '0')}</span>
                            <span> - </span>
                            <span>{settings.screensaver.endHour}:{settings.screensaver.endMinute.toString().padStart(2, '0')}</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DebugOverlay;
