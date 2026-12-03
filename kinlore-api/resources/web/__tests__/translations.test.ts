// T2.5: every key the code uses exists in en.json, and en.json has no unused keys.
// The ESLint rules for hard-coded JSX text and for dates outside lib/familyTime.ts are checked too.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import en from '../locales/en.json';

const WEB = join(import.meta.dirname, '..');
const API_ROOT = join(WEB, '..', '..');

/**
 * Keys the screens (phases 3 and 4) will use. A screen builder removes a prefix once the screen uses its keys;
 * the list must be empty when the web is done.
 */
const NOT_YET_USED_PREFIXES = ['app.title', 'common.', 'header.', 'kidPicker.', 'filters.', 'timeline.', 'tile.', 'agePill.', 'lookback.', 'viewer.', 'details.', 'errors.'];

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

const flatten = (node: unknown, prefix = ''): string[] =>
    typeof node === 'object' && node !== null
        ? Object.entries(node).flatMap(([key, value]) => flatten(value, prefix ? `${prefix}.${key}` : key))
        : [prefix];

const sourceFiles = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sourceFiles(path);
        return /\.tsx?$/.test(entry.name) && !/\.(test|d)\.tsx?$/.test(entry.name) ? [path] : [];
    });

// t('key'), i18n.t("key"), i18nKey="key" and i18nKey={'key'}.
const KEY_USE = /(?:\bt\(\s*|i18nKey=\{?\s*)(['"])([^'"]+)\1/g;
// A key built at run time cannot be checked: use a static key (a map of keys is fine).
const DYNAMIC_KEY_USE = /(?:\bt\(\s*|i18nKey=\{?\s*)`/;

const files = sourceFiles(WEB);
const usedKeys = new Set(files.flatMap((file) => [...readFileSync(file, 'utf8').matchAll(KEY_USE)].map((match) => match[2]!)));
const definedKeys = new Set(flatten(en).map((key) => key.replace(PLURAL_SUFFIX, '')));

describe('translations (T2.5)', () => {
    it('finds the source files and the keys they use', () => {
        expect(files.length).toBeGreaterThan(5);
        expect(usedKeys).toContain('age.newborn');
    });

    it('every key the code uses exists in en.json', () => {
        expect([...usedKeys].filter((key) => !definedKeys.has(key))).toEqual([]);
    });

    it('en.json has no unused keys', () => {
        const unused = [...definedKeys].filter((key) => !usedKeys.has(key) && !NOT_YET_USED_PREFIXES.some((prefix) => key.startsWith(prefix)));
        expect(unused).toEqual([]);
    });

    it('no key is built at run time', () => {
        expect(files.filter((file) => DYNAMIC_KEY_USE.test(readFileSync(file, 'utf8'))).map((file) => relative(WEB, file))).toEqual([]);
    });

    it('ESLint refuses hard-coded JSX text and dates outside the family date helper', async () => {
        const eslint = new ESLint({ cwd: API_ROOT });
        const [result] = await eslint.lintText('export const Probe = () => <p>Hello there</p>;\nexport const now = new Date();\n', {
            filePath: join(WEB, 'components', 'Probe.tsx'),
        });
        const rules = result!.messages.map((message) => message.ruleId);
        expect(rules).toContain('i18next/no-literal-string');
        expect(rules).toContain('no-restricted-syntax');
    }, 30000);
});
