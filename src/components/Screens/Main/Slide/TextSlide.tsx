/**
 * Text Slide Component
 */

import {
    TextStyle,
    FONT_FAMILY_CLASSES,
    FONT_SIZE_CLASSES,
    TEXT_ALIGN_CLASSES,
} from '../../../../types/appState';
import { useSettings } from '../../../../contexts/AppStateContext';

interface TextSlideProps {
    content: string;
    style: TextStyle;
}

const TextSlide = ({ content, style }: TextSlideProps) => {
    const { settings } = useSettings();
    const namaMasjid = settings?.brand?.name || 'Masjid Babul Gaffar';
    const alamatMasjid = settings?.brand?.address || '';

    const processedContent = (content || '')
        .replace(/\{\{\s*Nama Masjid\s*\}\}/gi, namaMasjid)
        .replace(/\{\{\s*namaMasjid\s*\}\}/gi, namaMasjid)
        .replace(/\{\{\s*Alamat Masjid\s*\}\}/gi, alamatMasjid)
        .replace(/\{\{\s*alamatMasjid\s*\}\}/gi, alamatMasjid);

    const classes = [
        FONT_SIZE_CLASSES[style.fontSize] || 'text-3xl',
        FONT_FAMILY_CLASSES[style.fontFamily] || 'font-poppins',
        TEXT_ALIGN_CLASSES[style.textAlign] || 'text-center',
        style.bold ? 'font-bold' : 'font-normal',
        style.italic ? 'italic' : '',
        'leading-relaxed',
        'whitespace-pre-line',
        'animate-fade-in',
    ].filter(Boolean).join(' ');

    return (
        <div className="flex-1 flex items-center justify-center p-8">
            <p
                className={classes}
                style={{ color: style.fontColor }}
            >
                {processedContent}
            </p>
        </div>
    );
};

export default TextSlide;
