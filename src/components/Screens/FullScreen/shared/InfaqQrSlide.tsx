import React from 'react';
import { useAppState } from '../../../../contexts/AppStateContext';
import { QrDisplayBox } from '../../../Utils/MasjidQr';
import IslamicPatternBg from '../../../Utils/IslamicPatternBg';

interface InfaqQrSlideProps {
    isSmall?: boolean;
}

const InfaqQrSlide: React.FC<InfaqQrSlideProps> = ({ isSmall = false }) => {
    const { settings } = useAppState();
    const qrSettings = settings.masjidQr;
    const qrLink = qrSettings?.link || 'https://al-gaffar.com/donasi';

    return (
        <div className={`w-full h-full flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-[#040e1d] via-[#07172c] to-[#040d1a] ${isSmall ? 'p-2' : 'p-8'}`}>
            {/* Subtle Islamic Geometric Arabesque Star Watermark */}
            <IslamicPatternBg />

            <QrDisplayBox 
                qrLink={qrLink} 
                qrLabel={qrSettings?.label || 'QR INFAQ'} 
                isInfaq={true} 
                isSmall={isSmall}
            />
        </div>
    );
};

export default InfaqQrSlide;
