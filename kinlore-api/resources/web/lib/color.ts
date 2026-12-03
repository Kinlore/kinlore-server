/** The contrast rule for avatar text, ported from kinlore-mobile/src/utils/color.ts. */

/** The two text colours an avatar can use: warm ink and white paper (the app's values in both themes). */
export const AVATAR_INK = '#241E1A';
export const AVATAR_PAPER = '#FFFFFF';

type Rgb = [number, number, number];

/** Reads #RGB, #RRGGBB, #RRGGBBAA, rgb() and rgba(). Returns null for anything else. */
const parseRgb = (color: string): Rgb | null => {
    const value = color.trim();
    const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(value);
    if (short) return [short[1]!, short[2]!, short[3]!].map((c) => parseInt(c + c, 16)) as Rgb;
    const long = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})?$/i.exec(value);
    if (long) return [long[1]!, long[2]!, long[3]!].map((c) => parseInt(c, 16)) as Rgb;
    const fn = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(value);
    if (fn) return [Number(fn[1]), Number(fn[2]), Number(fn[3])];
    return null;
};

// WCAG 2 relative luminance
const luminance = ([r, g, b]: Rgb): number => {
    const channel = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

/** WCAG 2 contrast ratio between two colours, from 1 to 21. Returns 1 when a colour cannot be read. */
export const contrastRatio = (a: string, b: string): number => {
    const rgbA = parseRgb(a);
    const rgbB = parseRgb(b);
    if (!rgbA || !rgbB) return 1;
    const [hi, lo] = [luminance(rgbA), luminance(rgbB)].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
};

/** The avatar text colour (white or warm ink) with the higher WCAG contrast on the kid's colour. */
export const avatarTextColor = (background: string, light: string = AVATAR_PAPER, dark: string = AVATAR_INK): string =>
    contrastRatio(background, light) >= contrastRatio(background, dark) ? light : dark;
