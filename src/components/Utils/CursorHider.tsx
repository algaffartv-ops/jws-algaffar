import { useEffect, useRef } from 'react';

const CursorHider = ({ timeout = 3000 }: { timeout?: number }) => {
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        const hideCursor = () => {
            document.body.style.cursor = 'none';
        };

        const showCursor = () => {
            document.body.style.cursor = 'default';

            if (timerRef.current) {
                clearTimeout(timerRef.current);
            }

            timerRef.current = setTimeout(hideCursor, timeout);
        };

        // Initial hide check
        timerRef.current = setTimeout(hideCursor, timeout);

        window.addEventListener('mousemove', showCursor);
        window.addEventListener('click', showCursor);
        window.addEventListener('keydown', showCursor);

        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
            window.removeEventListener('mousemove', showCursor);
            window.removeEventListener('click', showCursor);
            window.removeEventListener('keydown', showCursor);
            document.body.style.cursor = 'default'; // Restore on unmount
        };
    }, [timeout]);

    return null; // Component renders nothing
};

export default CursorHider;
