import * as React from 'react';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import { cn } from '../lib/utils.js';
import { CheckIcon } from '../icons/CustomIcons.js';

export const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ className, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    className={cn(
      'peer flex h-4 w-4 shrink-0 items-center justify-center rounded border border-slate-300 bg-white text-white transition-colors hover:border-[var(--ocean-500)] focus-visible:outline-none focus-visible:border-[var(--ocean-600)] focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]/20 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-[var(--ocean-600)] data-[state=checked]:bg-[var(--ocean-600)] cursor-pointer',
      className
    )}
    {...props}
  >
    <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
      <CheckIcon size={12} strokeWidth={2.75} aria-hidden="true" />
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
));
Checkbox.displayName = CheckboxPrimitive.Root.displayName;
