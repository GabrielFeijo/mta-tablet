import { cn } from '@/lib/cn';

export function TabletEmblem({ className }: { className?: string }) {
  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <path
        d="M18 3L30 7.5V16.8C30 24.4 24.9 30.6 18 33C11.1 30.6 6 24.4 6 16.8V7.5L18 3Z"
        fill="#16171A"
        stroke="#3D4046"
        strokeWidth="1.5"
      />
      <path
        d="M18 6.5L26.5 9.7V16.6C26.5 22.3 22.8 27 18 29.1C13.2 27 9.5 22.3 9.5 16.6V9.7L18 6.5Z"
        stroke="#3D4046"
        strokeWidth="1"
      />
      <path
        d="M12.5 15L18 11.2L23.5 15"
        stroke="#C8A455"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
      <path
        d="M14 19.5L18 16.5L22 19.5"
        stroke="#ECE8DC"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
      <rect x="16.5" y="22.5" width="3" height="3" fill="#D9482F" />
    </svg>
  );
}
