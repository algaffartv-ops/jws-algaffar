export type ClockStyle =
    | 'classic'
    | 'golden'
    | 'glass'
    | 'wood'
    | 'neon'
    | 'segmented'
    | 'emerald'
    | 'monochrome';

export interface ClockStyleProps {
    now: Date;
    variant?: 'header' | 'main';
}
