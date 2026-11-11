import { memo } from 'react';
import Brand from './Brand';
import ClockHeader from './ClockHeader';
import Tanggal from './Tanggal';

interface HeaderProps {
    onOpenSettings: () => void;
}

const Header = memo(({ onOpenSettings }: HeaderProps) => {
    return (
        <div className="flex justify-between items-start">
            <Brand onOpenSettings={onOpenSettings} />
            <ClockHeader />
            <Tanggal />
        </div>
    );
});

export default Header;
