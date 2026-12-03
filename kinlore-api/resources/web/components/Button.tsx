import type { ButtonHTMLAttributes } from 'react';
import { AVATAR_INK } from '../lib/color';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' };

const VARIANTS = {
    // Warm ink contrasts more than white on the primary colour in both themes (4.5:1 against 3.6:1), as the app picks it.
    primary: 'bg-primary border-primary',
    secondary: 'bg-surface-subtle border-border text-text-primary',
    ghost: 'bg-transparent border-transparent text-text-primary',
};

/** The app's medium button (kinlore-mobile components/ui/Button.tsx): 48 px high, radius 12, headline text. */
export const Button = ({ variant = 'primary', className = '', style, type = 'button', ...rest }: Props) => (
    <button
        type={type}
        className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-md border px-6 text-headline transition-opacity hover:opacity-90 active:opacity-75 ${VARIANTS[variant]} ${className}`}
        style={variant === 'primary' ? { color: AVATAR_INK, ...style } : style}
        {...rest}
    />
);
