"use client";

import React from "react";

const ICON_PATHS = {
  out: <path d="M6 18 18 6M9 6h9v9" />,
  right: <path d="M4 12h16m-6-6 6 6-6 6" />,
  left: <path d="M20 12H4m6-6-6 6 6 6" />,
  down: <path d="M12 4v16m-6-6 6 6 6-6" />,
  x: <path d="M5 5l14 14M19 5 5 19" />,
  plus: <path d="M12 4v16M4 12h16" />,
  minus: <path d="M4 12h16" />,
  flip: <path d="M4 9a8 8 0 0 1 14-4l2 2m0-5v5h-5M20 15a8 8 0 0 1-14 4l-2-2m0 5v-5h5" />,
  tick: <path d="m4 12 5 5L20 6" />,
  hanger: (
    <path d="M12 8.5c0-2 2.6-2 2.6-4.1A2.6 2.6 0 0 0 9.5 4M12 8.5 2.6 15.2c-1 .8-.5 2.3.8 2.3h17.2c1.3 0 1.8-1.5.8-2.3z" />
  ),
} as const;

export type IconName = keyof typeof ICON_PATHS;

export function Icon({
  name,
  size = 16,
  sw = 2,
  className = "",
}: {
  name: IconName;
  size?: number;
  sw?: number;
  className?: string;
}) {
  return (
    <svg
      className={"ico " + className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

export function ShoutMarks({
  size = 18,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={"shout " + className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 20 9 13M12.5 11.5 14 3M15.5 14.5 22 10" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={"wordmark " + className} aria-label="Venzo">
      <span className="s" aria-hidden="true">
        Venzo
      </span>
      <ShoutMarks size={15} />
    </span>
  );
}
