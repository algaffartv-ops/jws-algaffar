/**
 * spatialNavigation.ts
 * Robust 2D Spatial Navigation Utility for TV applications.
 * Handles moving focus between elements based on geometric positions,
 * directional cones, orthogonal alignment, and container constraints.
 */

export type Direction = 'up' | 'down' | 'left' | 'right';

const FOCUSABLE_SELECTOR = 'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]):not([disabled])';

/**
 * Finds the topmost active modal dialog container.
 * Returns null if no modal is active (i.e. on main digital signage display).
 */
export const getActiveModalContainer = (): HTMLElement | null => {
  const candidates = Array.from(document.querySelectorAll<HTMLElement>(
    '[role="dialog"], [data-modal="true"], .fixed.inset-0'
  )).filter(el => {
    // Exclude background fullscreen displays and hidden overlays
    if (el.classList.contains('pointer-events-none')) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    if (style.opacity !== '' && parseFloat(style.opacity) <= 0) return false;
    
    // Check z-index: modal dialogs have z-index >= 9999
    const zIndex = parseInt(style.zIndex, 10);
    return !isNaN(zIndex) && zIndex >= 9999;
  });

  if (candidates.length === 0) return null;

  // Sort by z-index descending, pick topmost
  candidates.sort((a, b) => {
    const zA = parseInt(window.getComputedStyle(a).zIndex, 10) || 0;
    const zB = parseInt(window.getComputedStyle(b).zIndex, 10) || 0;
    return zB - zA;
  });

  return candidates[0];
};

/**
 * Returns all currently visible and focusable elements within a container.
 */
export const getFocusables = (container: HTMLElement): HTMLElement[] => {
  const elements = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return elements.filter(candidate => {
    if ((candidate as any).disabled || candidate.getAttribute('aria-hidden') === 'true') return false;
    const style = window.getComputedStyle(candidate);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    if (style.opacity !== '' && parseFloat(style.opacity) <= 0) return false;
    const rect = candidate.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
};

/**
 * Move focus in a specified direction.
 * If container is provided, navigation is strictly constrained within it.
 * If container is omitted, navigation is constrained within the topmost active modal.
 * Returns true if focus successfully moved, false otherwise.
 */
export const moveFocus = (direction: Direction, container?: HTMLElement | null): boolean => {
  const targetContainer = container || getActiveModalContainer();
  // If no container and no active modal, do not move focus (prevents wild focus jumps on main screen)
  if (!targetContainer) return false;

  const focusables = getFocusables(targetContainer);
  if (focusables.length === 0) return false;

  const activeElement = document.activeElement as HTMLElement | null;
  const isCurrentlyFocused = activeElement &&
    activeElement !== document.body &&
    activeElement !== document.documentElement &&
    targetContainer.contains(activeElement) &&
    focusables.includes(activeElement);

  if (!isCurrentlyFocused) {
    // Focus first active tab or first focusable element
    const defaultTarget = focusables.find(el => el.getAttribute('data-active') === 'true' || el.hasAttribute('data-active-tab')) || focusables[0];
    defaultTarget.focus();
    defaultTarget.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'nearest' });
    return true;
  }

  const currentRect = activeElement!.getBoundingClientRect();
  const currentCenter = {
    x: (currentRect.left + currentRect.right) / 2,
    y: (currentRect.top + currentRect.bottom) / 2,
  };

  let bestCandidate: HTMLElement | null = null;
  let minScore = Infinity;

  for (const candidate of focusables) {
    if (candidate === activeElement) continue;

    const candRect = candidate.getBoundingClientRect();
    const candCenter = {
      x: (candRect.left + candRect.right) / 2,
      y: (candRect.top + candRect.bottom) / 2,
    };

    let primaryDist = 0;
    let orthoDist = 0;
    let overlap = 0;

    switch (direction) {
      case 'down': {
        // Candidate must be strictly below current element
        if (candRect.top < currentRect.top + 2 || candCenter.y <= currentCenter.y) continue;
        primaryDist = Math.max(0, candRect.top - currentRect.bottom);
        overlap = Math.max(0, Math.min(currentRect.right, candRect.right) - Math.max(currentRect.left, candRect.left));
        if (overlap > 0) {
          orthoDist = Math.abs(currentCenter.x - candCenter.x) * 0.2;
        } else {
          orthoDist = Math.min(Math.abs(candRect.left - currentRect.right), Math.abs(currentRect.left - candRect.right));
        }
        // Directional cone: prevent candidates that are too far sideways compared to downward distance
        if (overlap === 0 && orthoDist > (primaryDist + 25) * 3) continue;
        break;
      }
      case 'up': {
        // Candidate must be strictly above current element
        if (candRect.bottom > currentRect.bottom - 2 || candCenter.y >= currentCenter.y) continue;
        primaryDist = Math.max(0, currentRect.top - candRect.bottom);
        overlap = Math.max(0, Math.min(currentRect.right, candRect.right) - Math.max(currentRect.left, candRect.left));
        if (overlap > 0) {
          orthoDist = Math.abs(currentCenter.x - candCenter.x) * 0.2;
        } else {
          orthoDist = Math.min(Math.abs(candRect.left - currentRect.right), Math.abs(currentRect.left - candRect.right));
        }
        if (overlap === 0 && orthoDist > (primaryDist + 25) * 3) continue;
        break;
      }
      case 'right': {
        // Candidate must be strictly to the right of current element
        if (candRect.left < currentRect.left + 2 || candCenter.x <= currentCenter.x) continue;
        primaryDist = Math.max(0, candRect.left - currentRect.right);
        overlap = Math.max(0, Math.min(currentRect.bottom, candRect.bottom) - Math.max(currentRect.top, candRect.top));
        if (overlap > 0) {
          orthoDist = Math.abs(currentCenter.y - candCenter.y) * 0.2;
        } else {
          orthoDist = Math.min(Math.abs(candRect.top - currentRect.bottom), Math.abs(currentRect.top - candRect.bottom));
        }
        if (overlap === 0 && orthoDist > (primaryDist + 25) * 2.5) continue;
        break;
      }
      case 'left': {
        // Candidate must be strictly to the left of current element
        if (candRect.right > currentRect.right - 2 || candCenter.x >= currentCenter.x) continue;
        primaryDist = Math.max(0, currentRect.left - candRect.right);
        overlap = Math.max(0, Math.min(currentRect.bottom, candRect.bottom) - Math.max(currentRect.top, candRect.top));
        if (overlap > 0) {
          orthoDist = Math.abs(currentCenter.y - candCenter.y) * 0.2;
        } else {
          orthoDist = Math.min(Math.abs(candRect.top - currentRect.bottom), Math.abs(currentRect.top - candRect.bottom));
        }
        if (overlap === 0 && orthoDist > (primaryDist + 25) * 2.5) continue;
        break;
      }
    }

    // Weighted distance scoring: primary axis distance + orthogonal distance penalty - overlap reward
    const score = primaryDist + orthoDist * 2.5 - overlap * 0.5;

    if (score < minScore) {
      minScore = score;
      bestCandidate = candidate;
    }
  }

  if (bestCandidate) {
    bestCandidate.focus();
    bestCandidate.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'nearest' });
    return true;
  }

  return false;
};
