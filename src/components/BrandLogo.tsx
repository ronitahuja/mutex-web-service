import mutexLogo from '../assets/logo.png';

interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = '' }: BrandLogoProps) {
  return (
    <img
      src={mutexLogo}
      alt=""
      aria-hidden="true"
      className={`mutex-brand-logo${className ? ` ${className}` : ''}`}
      draggable={false}
    />
  );
}
