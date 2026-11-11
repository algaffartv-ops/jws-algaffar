import { useState, useRef } from 'react';
import { logger } from '../../utils/logger';
import { Terminal, Trash2, RefreshCcw, Search } from 'lucide-react';
import { format } from 'date-fns';

const LogViewer = () => {
    const [logs, setLogs] = useState(logger.getLogs().reverse());
    const [filter, setFilter] = useState('');
    const [levelFilter, setLevelFilter] = useState<string>('all');
    const scrollRef = useRef<HTMLDivElement>(null);

    const refreshLogs = () => {
        setLogs(logger.getLogs().reverse());
    };

    const clearLogs = () => {
        logger.clearLogs();
        refreshLogs();
    };

    const filteredLogs = logs.filter(log => {
        const matchesText = log.message.toLowerCase().includes(filter.toLowerCase());
        const matchesLevel = levelFilter === 'all' || log.level === levelFilter;
        return matchesText && matchesLevel;
    });

    const getLevelColor = (level: string) => {
        switch (level) {
            case 'error': return 'text-red-400 bg-red-400/10 border-red-400/20';
            case 'warn': return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20';
            case 'debug': return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
            default: return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
        }
    };

    return (
        <div className="flex flex-col h-full bg-[#0f172a] rounded-xl border border-white/10 overflow-hidden">
            {/* Header / Toolbar */}
            <div className="flex items-center justify-between p-4 bg-white/5 border-b border-white/10">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-500/20 rounded-lg">
                        <Terminal className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                        <h3 className="text-white font-bold">System Logs</h3>
                        <p className="text-xs text-white/40">Real-time application activity</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                        <input
                            type="text"
                            placeholder="Search logs..."
                            className="pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500/50 w-64"
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                        />
                    </div>
                    
                    <select 
                        className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                        value={levelFilter}
                        onChange={(e) => setLevelFilter(e.target.value)}
                    >
                        <option value="all">All Levels</option>
                        <option value="error">Error</option>
                        <option value="warn">Warning</option>
                        <option value="info">Info</option>
                        <option value="debug">Debug</option>
                    </select>

                    <button 
                        onClick={refreshLogs}
                        className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors"
                        title="Refresh"
                    >
                        <RefreshCcw className="w-5 h-5" />
                    </button>
                    <button 
                        onClick={clearLogs}
                        className="p-2 hover:bg-red-500/20 rounded-lg text-white/60 hover:text-red-400 transition-colors"
                        title="Clear All"
                    >
                        <Trash2 className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Log List */}
            <div className="flex-1 overflow-y-auto p-4 font-mono text-xs space-y-2 custom-scrollbar" ref={scrollRef}>
                {filteredLogs.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center opacity-20">
                        <Terminal className="w-12 h-12 mb-4" />
                        <p>No logs found</p>
                    </div>
                ) : (
                    filteredLogs.map((log, i) => (
                        <div key={i} className="p-3 bg-white/[0.02] border border-white/5 rounded-lg group hover:bg-white/[0.05] transition-colors">
                            <div className="flex items-start gap-3">
                                <span className="text-white/20 whitespace-nowrap">
                                    {format(new Date(log.timestamp), 'HH:mm:ss.SSS')}
                                </span>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getLevelColor(log.level)}`}>
                                    {log.level.toUpperCase()}
                                </span>
                                <p className="text-white/80 break-all leading-relaxed">
                                    {log.message}
                                </p>
                            </div>
                            {log.context && (
                                <div className="mt-2 ml-24 p-2 bg-black/40 rounded border border-white/5 text-[10px] text-white/40 overflow-hidden">
                                    <pre className="whitespace-pre-wrap">{JSON.stringify(log.context, null, 2)}</pre>
                                </div>
                            )}
                            {log.error && (
                                <div className="mt-2 ml-24 p-2 bg-red-900/20 rounded border border-red-500/20 text-[10px] text-red-400/60 overflow-hidden">
                                    <p className="font-bold mb-1">{log.error.name}: {log.error.message}</p>
                                    <pre className="whitespace-pre-wrap opacity-50">{log.error.stack}</pre>
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>

            {/* Footer Stats */}
            <div className="px-4 py-2 bg-white/5 border-t border-white/10 flex justify-between items-center text-[10px] text-white/40">
                <div className="flex gap-4">
                    <span>Total: {logs.length}</span>
                    <span>Filtered: {filteredLogs.length}</span>
                </div>
                <span>Auto-refreshing enabled</span>
            </div>
        </div>
    );
};

export default LogViewer;
