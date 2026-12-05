import React from 'react';
import { useAppState } from '../../../../contexts/AppStateContext';
import { QrCode } from 'lucide-react';
import QrSplitOverlay from './QrSplitOverlay';

interface InfaqQrSlideProps {
    isSmall?: boolean;
    onOpenSettings?: () => void;
    onOpenQuickAccess?: () => void;
}

const InfaqQrSlide: React.FC<InfaqQrSlideProps> = ({
    isSmall = false,
    onOpenSettings,
    onOpenQuickAccess,
}) => {
    const { settings } = useAppState();
    const qrSettings = settings.masjidQr;
    const finance = settings.onlineFinance;
    const brandName = settings.brand?.name || 'Masjid';

    return (
        <QrSplitOverlay
            badgeLabel="INFAQ & QRIS MASJID"
            badgeIcon={QrCode}
            title={qrSettings?.label?.trim() || `Infaq & Sedekah Digital ${brandName}`}
            guidance="Mari salurkan infaq & sedekah terbaik untuk kemakmuran masjid"
            qrPayload={qrSettings?.link || 'https://al-gaffar.com/donasi'}
            bankName={qrSettings?.bankName || finance?.bankName || ''}
            nomorRekening={qrSettings?.nomorRekening || finance?.nomorRekening || ''}
            atasNama={qrSettings?.atasNama || finance?.atasNama || ''}
            brandName={brandName}
            accentHex="#10B981"
            isCompactSlide={isSmall}
            onOpenSettings={onOpenSettings}
            onOpenQuickAccess={onOpenQuickAccess}
        />
    );
};

export default InfaqQrSlide;
