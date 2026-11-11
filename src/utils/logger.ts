/**
 * Logger Utility
 * Centralized logging system for the application
 */

type LogLevel = 'error' | 'warn' | 'info' | 'debug';

interface LogEntry {
    level: LogLevel;
    message: string;
    timestamp: string;
    error?: Error;
    context?: Record<string, unknown>;
}

class Logger {
    private logs: LogEntry[] = [];
    private maxLogs = 500; // Keep last 500 logs in memory

    private formatMessage(level: LogLevel, message: string, error?: Error, context?: Record<string, unknown>): string {
        const timestamp = new Date().toISOString();
        const contextStr = context ? ` ${JSON.stringify(context)}` : '';
        const errorStr = error ? ` Error: ${error.message}${error.stack ? `\n${error.stack}` : ''}` : '';
        return `[${timestamp}] [${level.toUpperCase()}] ${message}${contextStr}${errorStr}`;
    }

    private addLog(level: LogLevel, message: string, error?: Error, context?: Record<string, unknown>): void {
        const entry: LogEntry = {
            level,
            message,
            timestamp: new Date().toISOString(),
            error,
            context,
        };

        this.logs.push(entry);
        if (this.logs.length > this.maxLogs) {
            this.logs.shift();
        }

        // Also log to console
        const formatted = this.formatMessage(level, message, error, context);
        switch (level) {
            case 'error':
                console.error(formatted);
                break;
            case 'warn':
                console.warn(formatted);
                break;
            case 'info':
                console.log(formatted);
                break;
            case 'debug':
                console.debug(formatted);
                break;
        }
    }

    error(message: string, error?: Error, context?: Record<string, unknown>): void {
        this.addLog('error', message, error, context);
    }

    warn(message: string, context?: Record<string, unknown>): void {
        this.addLog('warn', message, undefined, context);
    }

    info(message: string, context?: Record<string, unknown>): void {
        this.addLog('info', message, undefined, context);
    }

    debug(message: string, context?: Record<string, unknown>): void {
        this.addLog('debug', message, undefined, context);
    }

    getLogs(): LogEntry[] {
        return [...this.logs];
    }

    clearLogs(): void {
        this.logs = [];
    }
}

export const logger = new Logger();
