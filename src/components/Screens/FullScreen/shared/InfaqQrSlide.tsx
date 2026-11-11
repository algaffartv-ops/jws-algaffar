import React from 'react';
import { useAppState } from '../../../../contexts/AppStateContext';
import { QrDisplayBox } from '../../../Utils/MasjidQr';

const InfaqQrSlide: React.FC = () => {
    const { settings } = useAppState();
    const qrSettings = settings.masjidQr;
    
    if (!qrSettings?.link) return null;

    return (
        <div className="w-full h-full flex items-center justify-center p-8">
            <QrDisplayBox 
                qrLink={qrSettings.link} 
                qrLabel={qrSettings.label || 'QR INFAQ'} 
                isInfaq={true} 
            />
        </div>
    );
};

export default InfaqQrSlide;
