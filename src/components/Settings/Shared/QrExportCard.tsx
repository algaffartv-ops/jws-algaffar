import React from 'react';
import QRCode from 'react-qr-code';
import { Download } from 'lucide-react';
import { downloadQrSvgAsPng } from '../../../utils/qrExport';
import { useToast } from '../../../contexts/ToastContext';
import { Button } from '../../ui';

export interface QrExportCardProps {
    elementId: string;
    value: string;
    title: string;
    description?: string;
    exportTitle: string;
    exportSubtitle?: string;
    exportFilename: string;
    exportFooter?: string;
    successMessage?: string;
    buttonLabel?: string;
    size?: number;
    extraActions?: React.ReactNode;
    className?: string;
}

/**
 * Shared QR preview card with high-resolution PNG export.
 * Used by MasjidQrSettingsForm, OnlineFinanceSettingsForm, and JumatSettingsForm.
 */
export const QrExportCard: React.FC<QrExportCardProps> = ({
    elementId,
    value,
    title,
    description,
    exportTitle,
    exportSubtitle,
    exportFilename,
    exportFooter = 'JWS DIGITAL MASJID',
    successMessage = 'Download Berhasil! QR Code telah disimpan.',
    buttonLabel = 'Download QR Code (PNG)',
    size = 140,
    extraActions,
    className = '',
}) => {
    const { showToast } = useToast();

    const handleDownload = () => {
        downloadQrSvgAsPng({
            elementId,
            filename: exportFilename,
            title: exportTitle,
            subtitle: exportSubtitle,
            footer: exportFooter,
            onSuccess: () => showToast(successMessage, 'success'),
            onError: (msg) => showToast(msg, 'error'),
        });
    };

    return (
        <div
            className={`flex flex-col sm:flex-row items-center gap-6 p-5 bg-[var(--color-bg-primary)] rounded-2xl border border-[var(--color-border)] overflow-hidden ${className}`}
        >
            <div className="bg-white p-3 rounded-2xl shadow-lg shrink-0">
                <QRCode id={elementId} value={value || 'https://masjid.id'} size={size} level="H" />
            </div>

            <div className="flex-1 w-full space-y-3 text-center sm:text-left min-w-0">
                <div className="w-full min-w-0">
                    <h4 className="font-bold text-[var(--color-text-primary)] break-words [overflow-wrap:anywhere]">{title}</h4>
                    {description && (
                        <p className="text-xs text-[var(--color-text-secondary)] mt-1 leading-relaxed break-words [overflow-wrap:anywhere]">
                            {description}
                        </p>
                    )}
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Download className="w-4 h-4" />}
                        onClick={handleDownload}
                    >
                        {buttonLabel}
                    </Button>
                    {extraActions}
                </div>
            </div>
        </div>
    );
};
