import React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../utils/cn';

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary-500 text-primary-50 hover:bg-primary-500/80",
        secondary: "border-transparent bg-neutral-500 text-neutral-50 hover:bg-neutral-500/80",
        destructive: "border-transparent bg-red-500 text-red-50 hover:bg-red-500/80",
        outline: "text-neutral-700",
        success: "border-transparent bg-success-500 text-success-50 hover:bg-success-500/80",
        warning: "border-transparent bg-yellow-500 text-yellow-50 hover:bg-yellow-500/80",
        info: "border-transparent bg-blue-500 text-blue-50 hover:bg-blue-500/80",
      },
      size: {
        default: "h-6 px-2.5 py-0.5 text-xs",
        sm: "h-5 px-2 py-0.5 text-xs",
        lg: "h-7 px-3 py-1 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

const Badge = React.forwardRef(({ 
  className, 
  variant, 
  size,
  children, 
  ...props 
}, ref) => {
  return (
    <div
      ref={ref}
      className={cn(badgeVariants({ variant, size, className }))}
      {...props}
    >
      {children}
    </div>
  );
});

Badge.displayName = "Badge";

export { Badge, badgeVariants };

