'use client';

import * as React from 'react';
import { cn } from 'cn';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';

function TooltipProvider({
  delay = 0,
  children,
}: {
  delay?: number;
  children: React.ReactNode;
}) {
  return (
    <BaseTooltip.Provider data-slot="tooltip-provider" delay={delay}>
      {children}
    </BaseTooltip.Provider>
  );
}

function Tooltip({ children }: { children: React.ReactNode }) {
  return <BaseTooltip.Root data-slot="tooltip">{children}</BaseTooltip.Root>;
}

function TooltipTrigger({
  asChild,
  children,
  ...props
}: React.ComponentProps<'button'> & {
  asChild?: boolean;
  children?: React.ReactNode;
}) {
  if (asChild && React.isValidElement(children)) {
    return (
      <BaseTooltip.Trigger
        data-slot="tooltip-trigger"
        render={children as React.ReactElement}
      />
    );
  }
  return (
    <BaseTooltip.Trigger data-slot="tooltip-trigger" {...props}>
      {children}
    </BaseTooltip.Trigger>
  );
}

function TooltipContent({
  className,
  children,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner sideOffset={4} className="z-[9999]">
        <BaseTooltip.Popup
          data-slot="tooltip-content"
          className={cn(
            'z-[9999] w-fit bg-foreground px-3 py-1.5 text-xs text-balance text-background',
            className,
          )}
          {...props}
        >
          {children}
          <BaseTooltip.Arrow className="z-50 fill-foreground [&>path]:stroke-foreground" />
        </BaseTooltip.Popup>
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  );
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
