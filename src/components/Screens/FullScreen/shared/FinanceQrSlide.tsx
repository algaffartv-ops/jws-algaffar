import React from 'react';
import { useAppState } from '../../../../contexts/AppStateContext';
import { DEFAULT_ONLINE_FINANCE_SETTINGS } from '../../../../types/appState';
import { QrDisplayBox } from '../../../Utils/MasjidQr';

const FinanceQrSlide: React.FC = () => {
    const { settings } = useAppState();
    const reportUrl = settings.onlineFinance?.reportUrl || DEFAULT_ONLINE_FINANCE_SETTINGS.reportUrl;
    
    if (!reportUrl) return null;

    return (
        <div className="w-full h-full flex items-center justify-center p-8">
            <QrDisplayBox 
                qrLink={reportUrl} 
                qrLabel="INFO KEUANGAN DETAIL" 
                isInfaq={false} 
            />
        </div>
    );
};

export default FinanceQrSlide;
