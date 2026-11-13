import React from 'react';
import { useAppState } from '../../../../contexts/AppStateContext';
import { QrDisplayBox } from '../../../Utils/MasjidQr';
import IslamicPatternBg from '../../../Utils/IslamicPatternBg';

const InfaqQrSlide: React.FC = () => {
    const { settings } = useAppState();
    const qrSettings = settings.masjidQr;
    const qrLink = qrSettings?.link || 'https://al-gaffar.com/donasi';

    return (
        <div className="w-full h-full flex items-center justify-center p-8 relative overflow-hidden bg-gradient-to-br from-[#040e1d] via-[#07172c] to-[#040d1a]">
            {/* Subtle Islamic Geometric Arabesque Star Watermark */}
            <IslamicPatternBg />

            <QrDisplayBox 
                qrLink={qrLink} 
                qrLabel={qrSettings?.label || 'QR INFAQ'} 
                isInfaq={true} 
            />
        </div>
    );
};

export default InfaqQrSlide;
