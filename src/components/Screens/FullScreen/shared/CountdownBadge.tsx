/**
 * CountdownBadge Component
 * Backward-compatible re-export delegating to canonical StateCountdownCard.
 */

export { default, formatCountdownMMSS } from '../../Shared/StateCountdownCard';
export type {
    StateCountdownCardProps as CountdownBadgeProps,
    StateCountdownPosition,
} from '../../Shared/StateCountdownCard';
