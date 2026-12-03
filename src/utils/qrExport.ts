/**
 * Unified QR SVG -> high-res PNG canvas download utility.
 * Replaces 3 duplicated implementations across MasjidQrSettingsForm,
 * OnlineFinanceSettingsForm, and JumatSettingsForm.
 */

export interface QrPngExportOptions {
    elementId: string;
    filename: string;
    title: string;
    subtitle?: string;
    subtitleColor?: string;
    footer?: string;
    onSuccess?: () => void;
    onError?: (message: string) => void;
}

export const sanitizeQrFilename = (name: string): string =>
    name.trim().replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'QR_Code';

export const downloadQrSvgAsPng = ({
    elementId,
    filename,
    title,
    subtitle,
    subtitleColor = '#059669',
    footer = 'JWS DIGITAL MASJID',
    onSuccess,
    onError,
}: QrPngExportOptions): boolean => {
    const svg = document.getElementById(elementId);
    if (!svg) {
        onError?.('Terjadi kesalahan: QR Code tidak ditemukan.');
        return false;
    }

    const svgClone = svg.cloneNode(true) as SVGSVGElement;
    svgClone.setAttribute('width', '800');
    svgClone.setAttribute('height', '800');

    const svgData = new XMLSerializer().serializeToString(svgClone);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
        canvas.width = 1000;
        canvas.height = 1200;
        if (ctx) {
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.drawImage(img, 100, 100, 800, 800);

            ctx.fillStyle = 'black';
            ctx.font = subtitle ? 'bold 45px sans-serif' : 'bold 50px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(title, canvas.width / 2, subtitle ? 970 : 1000);

            if (subtitle) {
                ctx.font = 'bold 24px sans-serif';
                ctx.fillStyle = subtitleColor;
                ctx.fillText(subtitle, canvas.width / 2, 1025);
            }

            if (footer) {
                ctx.font = subtitle ? '26px sans-serif' : '30px sans-serif';
                ctx.fillStyle = '#666666';
                ctx.fillText(footer, canvas.width / 2, 1080);
            }

            const pngFile = canvas.toDataURL('image/png');
            const downloadLink = document.createElement('a');
            downloadLink.download = filename.endsWith('.png') ? filename : `${filename}.png`;
            downloadLink.href = pngFile;
            document.body.appendChild(downloadLink);
            downloadLink.click();
            document.body.removeChild(downloadLink);

            onSuccess?.();
        }
        URL.revokeObjectURL(url);
    };

    img.onerror = () => {
        URL.revokeObjectURL(url);
        onError?.('Gagal memproses gambar QR Code.');
    };

    img.src = url;
    return true;
};
