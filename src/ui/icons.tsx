import type { ReactNode } from "react";

/** Outline icons, one stroke weight, drawn on a 24 grid. They take the text color. */
function Icon({ children, size = 24, filled = false }: { children: ReactNode; size?: number; filled?: boolean }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

type Props = { size?: number };

export const BackIcon = ({ size }: Props) => (
  <Icon size={size}>
    <path d="M14.5 5.5 8 12l6.5 6.5" />
  </Icon>
);

export const ChevronIcon = ({ size }: Props) => (
  <Icon size={size}>
    <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
  </Icon>
);

export const ChevronDownIcon = ({ size }: Props) => (
  <Icon size={size}>
    <path d="m5.5 9.5 6.5 6.5 6.5-6.5" />
  </Icon>
);

export const CloseIcon = ({ size }: Props) => (
  <Icon size={size}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Icon>
);

export const HelpIcon = ({ size }: Props) => (
  <Icon size={size}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.4 9.4a2.7 2.7 0 1 1 3.9 2.4c-.8.5-1.3 1-1.3 2" />
    <path d="M12 17.2v.1" />
  </Icon>
);

/** Today: the sun coming up over the hill. */
export const TodayIcon = ({ size }: Props) => (
  <Icon size={size}>
    <path d="M7.5 14.5a4.5 4.5 0 0 1 9 0" />
    <path d="M12 5v2M5.3 7.8l1.4 1.4M18.7 7.8l-1.4 1.4" />
    <path d="M2.5 19c3-2.6 6.2-3.9 9.5-3.9s6.500 1.300 9.500 3.900" />
  </Icon>
);

/** Leaderboard: a three-step podium. */
export const BoardIcon = ({ size }: Props) => (
  <Icon size={size}>
    <path d="M9 20V9.5h6V20" />
    <path d="M9 13.5H3.500V20M15 15.500h5.500V20" />
    <path d="M2.500 20h19" />
    <path d="M12 3.500v2.500" />
  </Icon>
);

/** Guide: an open book. */
export const GuideIcon = ({ size }: Props) => (
  <Icon size={size}>
    <path d="M12 7c-1.800-1.500-4.300-2-7.500-1.500v12c3.200-.5 5.700 0 7.500 1.500 1.800-1.500 4.300-2 7.500-1.500v-12C16.300 5 13.800 5.500 12 7Z" />
    <path d="M12 7v12" />
  </Icon>
);

export const ShareIcon = ({ size }: Props) => (
  <Icon size={size}>
    <path d="M12 15V4M8 7.500 12 3.500l4 4" />
    <path d="M6 11.500H5v8.500h14v-8.500h-1" />
  </Icon>
);

export const SaveIcon = ({ size }: Props) => (
  <Icon size={size}>
    <path d="M12 4v11M8 11.500l4 4 4-4" />
    <path d="M5 19.500h14" />
  </Icon>
);

export const CopyIcon = ({ size }: Props) => (
  <Icon size={size}>
    <rect x="9" y="9" width="10.500" height="10.500" rx="2.500" />
    <path d="M6 15H5.500a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 5.500 4h8A1.500 1.500 0 0 1 15 5.500V6" />
  </Icon>
);

export const SearchIcon = ({ size }: Props) => (
  <Icon size={size}>
    <circle cx="11" cy="11" r="6.500" />
    <path d="m16 16 4 4" />
  </Icon>
);

export const CheckIcon = ({ size }: Props) => (
  <Icon size={size}>
    <path d="m5 12.500 4.500 4.500L19 7.500" />
  </Icon>
);

export const RetryIcon = ({ size }: Props) => (
  <Icon size={size}>
    <path d="M19.500 12a7.500 7.500 0 1 1-2.400-5.500" />
    <path d="M19.500 4.500v4h-4" />
  </Icon>
);

export const NextIcon = ({ size }: Props) => (
  <Icon size={size}>
    <path d="M4.500 12h14M13 6.500l5.500 5.500-5.500 5.500" />
  </Icon>
);

export const ClockIcon = ({ size }: Props) => (
  <Icon size={size}>
    <circle cx="12" cy="12" r="8.500" />
    <path d="M12 7.500V12l3 2" />
  </Icon>
);

export const ListIcon = ({ size }: Props) => (
  <Icon size={size}>
    <path d="M8.500 7h11M8.500 12h11M8.500 17h11" />
    <path d="M4.500 7v.1M4.500 12v.1M4.500 17v.1" />
  </Icon>
);

/** The streak flame. Two fills, so it does not use the stroke set. */
export function FlameIcon({ size = 16 }: Props) {
  return (
    <svg className="flame" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M12.400 1.800c.600 3.200-1.300 4.900-3 6.800C7.600 10.600 6 12.600 6 15.300 6 19 8.700 22 12 22s6-3 6-6.700c0-2.500-1.200-4.400-2.300-5.900-.5 1.300-1.100 2.100-2 2.500.6-3.700-.1-7.400-1.300-10.100Z"
        fill="var(--flame)"
        stroke="var(--edge)"
        strokeWidth="1.600"
        strokeLinejoin="round"
      />
      <path d="M12 21c-1.800 0-3.100-1.400-3.100-3.200 0-1.700 1.300-2.700 3.100-5 1.800 2.300 3.100 3.300 3.100 5 0 1.800-1.300 3.200-3.100 3.200Z" fill="var(--flame-core)" />
    </svg>
  );
}
