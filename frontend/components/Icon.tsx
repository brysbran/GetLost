import type { ReactNode, SVGProps } from "react";

const paths = {
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></>,
  hiking: <><path d="m2 19 6.5-10 3.5 5 4-8 6 13H2Z" /><path d="m14.2 9.6 1.8 1.9 1.8-1.9" /></>,
  climbing: <path d="m2 20 6-8 4 3 4-11 6 16H2Zm13-12 2 4 2-1" />,
  mountain_biking: <><circle cx="5.5" cy="17.5" r="3.5" /><circle cx="18.5" cy="17.5" r="3.5" /><path d="m5.5 17.5 4-8 4 8h-8m8 0 3-11h-3m3 0 2 11M8 9.5h4" /></>,
  bookmark: <path d="M6 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4Z" />,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  arrowUp: <path d="M6 18 18 6M8 6h10v10" />,
  back: <path d="M20 12H5m6 6-6-6 6-6" />,
  search: <><circle cx="10.8" cy="10.8" r="5.8" /><path d="m15 15 4.5 4.5" /></>,
  pin: <><path d="M19 10c0 4-7 10-7 10S5 14 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2" /></>,
  locate: <><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3" /></>,
  map: <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15" />,
  list: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  distance: <><path d="m3 16 13-13 5 5L8 21l-5-5Z" /><path d="m13 6 2 2m-6 2 2 2m-6 2 2 2" /></>,
  elevation: <path d="M3 19 11 8l4 6 2-3 4 8H3Zm12-13 3-3 3 3m-3-3v6" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof paths;

export default function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {paths[name]}
    </svg>
  );
}
