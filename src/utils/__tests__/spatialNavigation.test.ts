import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { moveFocus } from '../spatialNavigation';

describe('spatialNavigation', () => {
    let container: HTMLDivElement;

    beforeEach(() => {
        if (!HTMLElement.prototype.scrollIntoView) {
            HTMLElement.prototype.scrollIntoView = () => {};
        }
        container = document.createElement('div');
        container.setAttribute('role', 'dialog');
        container.style.display = 'block';
        container.style.visibility = 'visible';
        container.style.opacity = '1';
        container.style.zIndex = '10000';
        document.body.appendChild(container);
    });

    afterEach(() => {
        if (container.parentNode) {
            container.parentNode.removeChild(container);
        }
        document.body.innerHTML = '';
    });

    const createMockButton = (
        id: string,
        rect: { left: number; top: number; width: number; height: number }
    ): HTMLButtonElement => {
        const btn = document.createElement('button');
        btn.id = id;
        btn.textContent = id;
        btn.getBoundingClientRect = () => ({
            left: rect.left,
            top: rect.top,
            right: rect.left + rect.width,
            bottom: rect.top + rect.height,
            width: rect.width,
            height: rect.height,
            x: rect.left,
            y: rect.top,
            toJSON: () => {},
        });
        container.appendChild(btn);
        return btn;
    };

    it('should not move focus when no modal exists and no container provided', () => {
        document.body.removeChild(container);
        const result = moveFocus('down');
        expect(result).toBe(false);
    });

    it('should focus the first element when nothing is focused', () => {
        const b1 = createMockButton('b1', { left: 10, top: 10, width: 50, height: 30 });
        createMockButton('b2', { left: 70, top: 10, width: 50, height: 30 });

        const moved = moveFocus('right', container);
        expect(moved).toBe(true);
        expect(document.activeElement).toBe(b1);
    });

    it('should navigate horizontally with ArrowRight and ArrowLeft', () => {
        const b1 = createMockButton('b1', { left: 10, top: 10, width: 50, height: 30 });
        const b2 = createMockButton('b2', { left: 70, top: 10, width: 50, height: 30 });
        const b3 = createMockButton('b3', { left: 130, top: 10, width: 50, height: 30 });

        b1.focus();
        expect(document.activeElement).toBe(b1);

        const movedRight1 = moveFocus('right', container);
        expect(movedRight1).toBe(true);
        expect(document.activeElement).toBe(b2);

        const movedRight2 = moveFocus('right', container);
        expect(movedRight2).toBe(true);
        expect(document.activeElement).toBe(b3);

        const movedLeft = moveFocus('left', container);
        expect(movedLeft).toBe(true);
        expect(document.activeElement).toBe(b2);
    });

    it('should navigate vertically with ArrowDown and ArrowUp strictly matching column', () => {
        // Grid 2x2:
        // [r1c1] [r1c2]
        // [r2c1] [r2c2]
        const r1c1 = createMockButton('r1c1', { left: 10, top: 10, width: 50, height: 30 });
        createMockButton('r1c2', { left: 70, top: 10, width: 50, height: 30 });
        const r2c1 = createMockButton('r2c1', { left: 10, top: 60, width: 50, height: 30 });
        const r2c2 = createMockButton('r2c2', { left: 70, top: 60, width: 50, height: 30 });

        r1c1.focus();

        // Down from r1c1 should go to r2c1 (same column)
        const movedDown = moveFocus('down', container);
        expect(movedDown).toBe(true);
        expect(document.activeElement).toBe(r2c1);

        // Right from r2c1 should go to r2c2
        moveFocus('right', container);
        expect(document.activeElement).toBe(r2c2);

        // Up from r2c2 should go to r1c2 (same column)
        const movedUp = moveFocus('up', container);
        expect(movedUp).toBe(true);
        expect(document.activeElement).toBe(document.getElementById('r1c2'));
    });

    it('should ignore disabled and hidden elements', () => {
        const b1 = createMockButton('b1', { left: 10, top: 10, width: 50, height: 30 });
        const bDisabled = createMockButton('bDisabled', { left: 70, top: 10, width: 50, height: 30 });
        bDisabled.disabled = true;
        const b3 = createMockButton('b3', { left: 130, top: 10, width: 50, height: 30 });

        b1.focus();
        const moved = moveFocus('right', container);
        expect(moved).toBe(true);
        expect(document.activeElement).toBe(b3);
    });
});
