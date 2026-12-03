import js from '@eslint/js';
import i18next from 'eslint-plugin-i18next';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Family dates go through resources/web/lib/familyTime.ts only (plan task 2.10).
const FAMILY_TIME = 'Use lib/familyTime.ts (familyNow, familyToday, toFamilyDateTime) for dates, or performance.now() for durations.';

export default defineConfig([
    { ignores: ['public/**', 'vendor/**', 'node_modules/**'] },
    {
        files: ['resources/web/**/*.{ts,tsx}'],
        extends: [js.configs.recommended, tseslint.configs.recommended, reactHooks.configs.flat.recommended, i18next.configs['flat/recommended']],
        languageOptions: { globals: globals.browser },
        rules: {
            // Plain text in JSX markup must come from the translation files.
            'i18next/no-literal-string': ['error', { mode: 'jsx-text-only' }],
            'no-restricted-syntax': [
                'error',
                { selector: "NewExpression[callee.name='Date']", message: FAMILY_TIME },
                { selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']", message: FAMILY_TIME },
                {
                    selector: "CallExpression[callee.object.name='DateTime'][callee.property.name=/^(now|local|utc|fromMillis|fromISO|fromJSDate|fromObject|fromSeconds|fromFormat|fromSQL|fromRFC2822|fromHTTP)$/]",
                    message: FAMILY_TIME,
                },
            ],
        },
    },
    {
        files: ['resources/web/lib/familyTime.ts', 'resources/web/**/*.test.{ts,tsx}', 'resources/web/**/__tests__/**'],
        rules: { 'no-restricted-syntax': 'off' },
    },
]);
