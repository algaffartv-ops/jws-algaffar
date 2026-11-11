/// <reference types="vitest" />
import 'vitest';
import { DEFAULT_THEMES as themes } from '../themes';

describe('Themes', () => {
  describe('themes array', () => {
    it('should have at least one theme', () => {
      expect(themes).toBeDefined();
      expect(themes.length).toBeGreaterThan(0);
    });

    it('should have default theme', () => {
      const defaultTheme = themes.find(t => t.id === 'default');
      expect(defaultTheme).toBeDefined();
      expect(defaultTheme?.name).toBe('Default');
    });

    it('each theme should have required properties', () => {
      themes.forEach(theme => {
        expect(theme).toHaveProperty('id');
        expect(theme).toHaveProperty('name');
        expect(theme).toHaveProperty('color');
        expect(typeof theme.id).toBe('string');
        expect(typeof theme.name).toBe('string');
        expect(typeof theme.color).toBe('string');
      });
    });

    it('theme ids should be unique', () => {
      const ids = themes.map(t => t.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    it('should have all 17 themes', () => {
      expect(themes).toHaveLength(17);

      const themeIds = themes.map(t => t.id);
      expect(themeIds).toContain('default');
      expect(themeIds).toContain('emerald');
      expect(themeIds).toContain('midnight');
      expect(themeIds).toContain('sunset');
      expect(themeIds).toContain('ocean');
      expect(themeIds).toContain('earth');
      expect(themeIds).toContain('luxury');
      expect(themeIds).toContain('minimal');
    });

    it('theme colors should be valid hex codes', () => {
      // Support both #RRGGBB and #RRGGBBAA formats
      const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{8})$/;
      themes.forEach(theme => {
        expect(hexRegex.test(theme.color)).toBe(true);
      });
    });
  });
});
