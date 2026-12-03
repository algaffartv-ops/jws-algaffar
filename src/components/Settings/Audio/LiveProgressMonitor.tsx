import React, { useState, useEffect } from 'react';

export const formatAudioTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export interface LiveProgressMonitorProps {
    startTime: number;
    durationMinutes: number;
}

export const LiveProgressMonitor: React.FC<LiveProgressMonitorProps> = ({ startTime, durationMinutes }) => {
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
                    <span className="text-[10px] font-black text-emerald-500 uppercase tracking-tighter">
                        Live Session Progress
                    </span>
                </div>
                <div className="text-[10px] font-mono font-bold text-[var(--color-text-secondary)]">
                    {formatAudioTime(elapsed)} / {formatAudioTime(totalSeconds)}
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
