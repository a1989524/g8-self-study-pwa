import React from 'react';
import { ICON_PATHS, type AppIconName } from '../data/iconManifest';

export interface AppIconProps {
  name: AppIconName;
  size?: number;
  className?: string;
  alt?: string;
  decorative?: boolean;
}

export const AppIcon: React.FC<AppIconProps> = ({
  name,
  size = 20,
  className,
  alt = '',
  decorative = true,
}) => {
  const classes = className ? `app-icon-img ${className}` : 'app-icon-img';
  return (
    <img
      className={classes}
      src={ICON_PATHS[name]}
      width={size}
      height={size}
      alt={decorative ? '' : alt}
      aria-hidden={decorative || undefined}
      decoding="async"
      draggable={false}
    />
  );
};
