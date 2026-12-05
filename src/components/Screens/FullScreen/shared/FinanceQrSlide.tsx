import React from 'react';
import { useAppState } from '../../../../contexts/AppStateContext';
import { DEFAULT_ONLINE_FINANCE_SETTINGS } from '../../../../types/appState';
import { Wallet } from 'lucide-react';
import QrSplitOverlay from './QrSplitOverlay';

interface FinanceQrSlideProps {
    isSmall?: boolean;
    onOpenSettings?: () => void;
    onOpenQuickAccess?: () => void;
}

const FinanceQrSlide: React.FC<FinanceQrSlideProps> = ({
    isSmall = false,
    onOpenSettings,
    onOpenQuickAccess,
}) => {
    const { settings } = useAppState();
    const finance = settings.onlineFinance;
    const qrCfg = settings.masjidQr;
    const brandName = settings.brand?.name || 'Masjid';
    const reportUrl =
        finance?.reportUrl?.trim() ||
        finance?.url?.trim() ||
        DEFAULT_ONLINE_FINANCE_SETTINGS.reportUrl ||
        qrCfg?.link ||
        '';

    if (!reportUrl) return null;

    return (
        <QrSplitOverlay
            badgeLabel="TRANSPARANSI KAS ONLINE"
            badgeIcon={Wallet}
            title="LAPORAN KEUANGAN DETAIL"
            guidance="Scan QR Code untuk melihat rincian laporan kas masjid secara transparan"
            qrPayload={reportUrl}
            bankName={finance?.bankName || qrCfg?.bankName || ''}
            nomorRekening={finance?.nomorRekening || qrCfg?.nomorRekening || ''}
            atasNama={finance?.atasNama || qrCfg?.atasNama || ''}
            brandName={brandName}
            accentHex="#10B981"
            isCompactSlide={isSmall}
            onOpenSettings={onOpenSettings}
            onOpenQuickAccess={onOpenQuickAccess}
        />
    );
};

export default FinanceQrSlide;
