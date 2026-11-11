import { Component, ErrorInfo, ReactNode } from 'react';
import { logger } from '../utils/logger';

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
    errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error: Error): Partial<State> {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        logger.error('ErrorBoundary caught an error', error, {
            componentStack: errorInfo.componentStack,
            errorBoundary: true
        });
        this.setState({ errorInfo });
    }

    handleClearStorage = async () => {
        try {
            // 1. Clear LocalStorage
            localStorage.clear();
            
            // 2. Break any existing loops by reloading after a small delay
            logger.info('Storage cleared, reloading...');
            setTimeout(() => {
                window.location.reload();
            }, 100);
        } catch (e) {
            logger.error('Failed to clear storage', e instanceof Error ? e : new Error(String(e)));
            // Fallback reload
            window.location.reload();
        }
    };

    render() {
        if (this.state.hasError) {
            return (
                <div style={{
                    height: '100vh',
                    width: '100vw',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: '#1a1a2e',
                    color: 'white',
                    padding: '20px',
                    textAlign: 'center'
                }}>
                    <h1 style={{ fontSize: '24px', marginBottom: '16px', color: '#ff6b6b' }}>
                        ⚠️ Terjadi Kesalahan
                    </h1>
                    <p style={{ fontSize: '14px', marginBottom: '8px', opacity: 0.8 }}>
                        {this.state.error?.message || 'Unknown error'}
                    </p>
                    <pre style={{
                        fontSize: '10px',
                        backgroundColor: 'rgba(255,255,255,0.1)',
                        padding: '12px',
                        borderRadius: '8px',
                        maxWidth: '90%',
                        overflow: 'auto',
                        marginBottom: '20px'
                    }}>
                        {this.state.error?.stack?.slice(0, 500)}
                    </pre>
                    <button
                        onClick={this.handleClearStorage}
                        style={{
                            padding: '12px 24px',
                            backgroundColor: '#4ecdc4',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '16px',
                            cursor: 'pointer'
                        }}
                    >
                        Reset Data & Reload
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
