import React from 'react';
import { useAppState } from '../../../../contexts/AppStateContext';
import { DEFAULT_ONLINE_FINANCE_SETTINGS } from '../../../../types/appState';
import { QrDisplayBox } from '../../../Utils/MasjidQr';
import IslamicPatternBg from '../../../Utils/IslamicPatternBg';

const FinanceQrSlide: React.FC = () => {
    const { settings } = useAppState();
    const reportUrl = settings.onlineFinance?.reportUrl || DEFAULT_ONLINE_FINANCE_SETTINGS.reportUrl;
    
    if (!reportUrl) return null;

    return (
        <div className="w-full h-full flex items-center justify-center p-8 relative overflow-hidden bg-gradient-to-br from-[#040e1d] via-[#07172c] to-[#040d1a]">
            {/* Subtle Islamic Geometric Arabesque Star Watermark */}
            <IslamicPatternBg />

            <QrDisplayBox 
                qrLink={reportUrl} 
                qrLabel="INFO KEUANGAN DETAIL" 
                isInfaq={false} 
            />
        </div>
    );
};

export default FinanceQrSlide;
