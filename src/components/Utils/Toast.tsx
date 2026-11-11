import { motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useEffect } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastProps {
    message: string;
    type?: ToastType;
    duration?: number;
    onClose: () => void;
}

const Toast = ({ message, type = 'info', duration = 3000, onClose }: ToastProps) => {
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose();
        }, duration);
        return () => clearTimeout(timer);
    }, [duration, onClose]);

    const styles = {
        success: {
            bg: 'bg-emerald-500/20',
            border: 'border-emerald-500/30',
            text: 'text-emerald-400',
            iconBg: 'bg-emerald-500/20',
            glow: 'shadow-emerald-500/20'
        },
        error: {
            bg: 'bg-red-500/20',
            border: 'border-red-500/30',
            text: 'text-red-400',
            iconBg: 'bg-red-500/20',
            glow: 'shadow-red-500/20'
        },
        info: {
            bg: 'bg-blue-500/20',
            border: 'border-blue-500/30',
            text: 'text-blue-400',
            iconBg: 'bg-blue-500/20',
            glow: 'shadow-blue-500/20'
        },
        warning: {
            bg: 'bg-amber-500/20',
            border: 'border-amber-500/30',
            text: 'text-amber-400',
            iconBg: 'bg-amber-500/20',
            glow: 'shadow-amber-500/20'
        },
    };

    const icons = {
        success: <CheckCircle2 className="w-5 h-5" />,
        error: <AlertCircle className="w-5 h-5" />,
        info: <Info className="w-5 h-5" />,
        warning: <AlertCircle className="w-5 h-5" />,
    };

    const currentStyle = styles[type];

    return (
        <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9, x: '-50%' }}
            animate={{ opacity: 1, y: 0, scale: 1, x: '-50%' }}
            exit={{ opacity: 0, y: 20, scale: 0.9, x: '-50%' }}
            className={`
                fixed bottom-12 left-1/2 -translate-x-1/2 z-[999999] 
                flex items-center gap-4 px-6 py-4 rounded-2xl shadow-2xl border backdrop-blur-xl
                ${currentStyle.bg} ${currentStyle.border} ${currentStyle.text} ${currentStyle.glow}
            `}
            style={{ minWidth: '320px', maxWidth: '90vw' }}
        >
            <div className={`flex-shrink-0 p-2 rounded-xl ${currentStyle.iconBg}`}>
                {icons[type]}
            </div>
            <div className="flex-1">
                <p className="font-bold text-base leading-tight drop-shadow-sm">{message}</p>
            </div>
            <button 
                onClick={onClose}
                className="flex-shrink-0 hover:bg-white/10 p-1.5 rounded-lg transition-colors"
            >
                <X className="w-4 h-4 opacity-70" />
            </button>
            
            {/* Animated Progress Bar */}
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/5 overflow-hidden rounded-b-2xl">
                <motion.div 
                    initial={{ width: '100%' }}
                    animate={{ width: '0%' }}
                    transition={{ duration: duration / 1000, ease: 'linear' }}
                    className={`h-full ${type === 'success' ? 'bg-emerald-500' : type === 'error' ? 'bg-red-500' : type === 'info' ? 'bg-blue-500' : 'bg-amber-500'} opacity-50`}
                />
            </div>
        </motion.div>
    );
};

export default Toast;
