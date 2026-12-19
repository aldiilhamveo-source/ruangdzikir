import React from 'react';

interface AnimatedCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  style?: React.CSSProperties;
  index?: number;
  stableId?: string | number;
  [key: string]: any;
}

export default function AnimatedCard({
  children,
  className = '',
  onClick,
  style = {},
  index = 0,
  stableId,
  ...props
}: AnimatedCardProps) {
  return (
    <div
      onClick={onClick}
      style={{
        animationDelay: `${index * 30}ms`,
        ...style,
      }}
      className={`animated-card enter ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
