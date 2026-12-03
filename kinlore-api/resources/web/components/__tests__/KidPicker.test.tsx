// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../../i18n';
import { initialSelection, type KidSelection } from '../../lib/kidSelection';
import { KidPicker } from '../KidPicker';
import { kid, stubBrowser } from './setup';

const kids = [kid('a', 'Ava'), kid('b', 'Ben'), kid('c', 'Cleo')];

const onClose = vi.fn();
const onChange = vi.fn<(selection: KidSelection) => void>();
const latest = () => onChange.mock.lastCall?.[0];

const Harness = () => {
    const [selection, setSelection] = useState<KidSelection>(initialSelection(kids, null)!);
    const change = (next: KidSelection) => {
        onChange(next);
        setSelection(next);
    };
    return <KidPicker open kids={kids} selection={selection} onChange={change} onClose={onClose} />;
};

beforeEach(() => {
    stubBrowser();
    onClose.mockReset();
    onChange.mockReset();
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe('KidPicker', () => {
    it('opens as a modal dialog in single mode, and a pick switches the child and closes', async () => {
        render(<Harness />);
        expect(screen.getByRole('dialog', { name: 'Choose a child' })).toHaveProperty('open', true);
        expect(screen.getByRole('radio', { name: /^Ava,/ }).getAttribute('aria-checked')).toBe('true');
        await userEvent.click(screen.getByRole('radio', { name: /^Ben,/ }));
        expect(latest()).toEqual({ activeKidId: 'b', selectedKidIds: ['b'], multiSelect: false });
        expect(onClose).toHaveBeenCalledOnce();
    });

    it('selects several children with checkboxes, and Done closes', async () => {
        render(<Harness />);
        await userEvent.click(screen.getByRole('button', { name: 'Select several' }));
        expect(screen.getByRole('dialog', { name: 'Choose children' })).toBeTruthy();
        await userEvent.click(screen.getByRole('checkbox', { name: /^Cleo,/ }));
        expect(latest()?.selectedKidIds).toEqual(['a', 'c']);
        expect(screen.getByRole('checkbox', { name: /^Ben,/ }).getAttribute('aria-checked')).toBe('false');
        await userEvent.click(screen.getByRole('button', { name: 'Done (2 selected)' }));
        expect(onClose).toHaveBeenCalledOnce();
    });

    it('Select all takes every child, Clear goes back to the active child', async () => {
        render(<Harness />);
        await userEvent.click(screen.getByRole('button', { name: 'Select several' }));
        await userEvent.click(screen.getByRole('button', { name: 'Select all' }));
        expect(latest()?.selectedKidIds).toEqual(['a', 'b', 'c']);
        expect(screen.getByRole('button', { name: 'Done (3 selected)' })).toBeTruthy();
        await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
        expect(latest()?.selectedKidIds).toEqual(['a']);
    });

    it('the last selected child cannot be cleared', async () => {
        render(<Harness />);
        await userEvent.click(screen.getByRole('button', { name: 'Select several' }));
        await userEvent.click(screen.getByRole('checkbox', { name: /^Ava,/ }));
        expect(latest()?.selectedKidIds).toEqual(['a']);
        expect(screen.getByRole('checkbox', { name: /^Ava,/ }).getAttribute('aria-checked')).toBe('true');
    });

    it('Select one goes back to single mode with the first selected child', async () => {
        render(<Harness />);
        await userEvent.click(screen.getByRole('button', { name: 'Select several' }));
        await userEvent.click(screen.getByRole('checkbox', { name: /^Ben,/ }));
        await userEvent.click(screen.getByRole('button', { name: 'Select one' }));
        expect(latest()).toEqual({ activeKidId: 'a', selectedKidIds: ['a'], multiSelect: false });
        expect(screen.getAllByRole('radio')).toHaveLength(3);
    });

    it('Esc (the dialog close event) closes the picker', () => {
        render(<Harness />);
        screen.getByRole('dialog').dispatchEvent(new Event('close'));
        expect(onClose).toHaveBeenCalled();
    });
});
