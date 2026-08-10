/** Line-art marks in a single stroke weight so the category rail reads as one set. */
export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  const paths: Record<string, React.ReactNode> = {
    cup: (
      <>
        <path d="M6 6h12l-1.4 12.2a2 2 0 0 1-2 1.8H9.4a2 2 0 0 1-2-1.8Z" {...common} />
        <path d="M6.6 10.5h10.8" {...common} />
      </>
    ),
    olive: (
      <>
        <path d="M5 5h14l-7 7Z" {...common} />
        <path d="M12 12v6" {...common} />
        <path d="M8.5 18h7" {...common} />
      </>
    ),
    grill: (
      <>
        <path d="M4 8h16" {...common} />
        <path d="M5.5 8l1.6 7.4a2 2 0 0 0 2 1.6h5.8a2 2 0 0 0 2-1.6L18.5 8" {...common} />
        <path d="M8.5 17.2 7.6 21M15.5 17.2l.9 3.8" {...common} />
        <path d="M9 5.2c0-1 1-1.2 1-2.2M13 5.2c0-1 1-1.2 1-2.2" {...common} />
      </>
    ),
    cookie: (
      <>
        <circle cx="12" cy="12" r="8.2" {...common} />
        <circle cx="9.6" cy="10" r="1" fill="currentColor" stroke="none" />
        <circle cx="14" cy="9.4" r="1" fill="currentColor" stroke="none" />
        <circle cx="12.6" cy="14.4" r="1" fill="currentColor" stroke="none" />
        <circle cx="9.2" cy="14.6" r="1" fill="currentColor" stroke="none" />
      </>
    ),
    trophy: (
      <>
        <path d="M7.5 4h9v4.6a4.5 4.5 0 0 1-9 0Z" {...common} />
        <path d="M7.5 5.4H5a2.6 2.6 0 0 0 2.6 4.4M16.5 5.4H19a2.6 2.6 0 0 1-2.6 4.4" {...common} />
        <path d="M12 13.2V17M8.8 20h6.4M9.8 17h4.4l.7 3H9.1Z" {...common} />
      </>
    ),
    star: (
      <path d="m12 3.6 2.5 5.4 5.9.7-4.4 4 1.2 5.8L12 16.6 6.8 19.5 8 13.7l-4.4-4 5.9-.7Z" {...common} />
    ),
  };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {paths[name] ?? paths.star}
    </svg>
  );
}

export const ICON_CHOICES = ['cup', 'olive', 'grill', 'cookie', 'trophy', 'star'] as const;
