import { describe, expect, it } from 'vitest';
import { AVATAR_INK, AVATAR_PAPER, avatarTextColor, contrastRatio } from '../color';

describe('avatar text colour', () => {
    it('picks the colour with the higher contrast', () => {
        expect(avatarTextColor('#5F7FA8')).toBe(AVATAR_PAPER); // Slate Blue
        expect(avatarTextColor('#D0A03B')).toBe(AVATAR_INK); // Ochre
        expect(contrastRatio('#000', '#fff')).toBeCloseTo(21);
        expect(contrastRatio('nope', '#fff')).toBe(1);
    });
});
