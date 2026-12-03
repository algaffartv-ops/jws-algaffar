import React from 'react';
import { LucideIcon, User, Users } from 'lucide-react';
import SlideHeader from './SlideHeader';

export interface OfficerRowItem {
    label: string;
    value: string;
    color: string;
    borderColor: string;
}

export interface OfficerRowCardProps {
    item: OfficerRowItem;
    valueClassName?: string;
}

export const OfficerRowCard: React.FC<OfficerRowCardProps> = ({
    item,
    valueClassName = 'text-4xl xl:text-5xl font-roboto font-medium',
}) => (
    <div
        className={`relative overflow-hidden flex items-center justify-between p-8 bg-gradient-to-br ${item.color} rounded-3xl border-2 ${item.borderColor} shadow-xl group hover:scale-[1.01] transition-all duration-300`}
    >
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="relative z-10 flex items-center gap-8 w-1/3 flex-shrink-0">
            <div className="p-4 rounded-2xl bg-white/20">
                <User className="w-10 h-10 text-white" />
            </div>
            <span className="text-4xl text-white font-black uppercase tracking-wider">{item.label}</span>
        </div>
        <div className="relative z-10 flex-1 text-right ml-8">
            <span className={`${valueClassName} text-white drop-shadow-lg leading-tight line-clamp-2`}>
                {item.value || '-'}
            </span>
        </div>
    </div>
);

export interface OfficerListSlideProps {
    title: string;
    subtitle: string;
    accentColor: string;
    icon?: LucideIcon;
    officers: OfficerRowItem[];
    valueClassName?: string;
}

/**
 * Unified fullscreen Officer / Petugas slide organism replacing 4 duplicated
 * implementations across Jumat, Ramadhan, Idul Fitri, and Idul Adha screens.
 */
export const OfficerListSlide: React.FC<OfficerListSlideProps> = ({
    title,
    subtitle,
    accentColor,
    icon = Users,
    officers,
    valueClassName,
}) => (
    <div className="flex flex-col items-center justify-center h-full px-8 animate-fade-in w-full">
        <SlideHeader icon={icon} title={title} subtitle={subtitle} accentColor={accentColor} />
        <div className="w-full max-w-[95%] backdrop-blur-xl bg-black/30 border-2 border-white/10 rounded-3xl p-8 shadow-2xl">
            <div className="space-y-6">
                {officers.map((item, idx) => (
                    <OfficerRowCard key={idx} item={item} valueClassName={valueClassName} />
                ))}
            </div>
        </div>
    </div>
);

export default OfficerListSlide;
