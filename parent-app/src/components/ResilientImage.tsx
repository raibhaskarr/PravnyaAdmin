import { useState, type ReactNode } from "react";

type ResilientImageProps = {
  src: string;
  alt?: string;
  className?: string;
  draggable?: boolean;
  loading?: "eager" | "lazy";
  fallback?: ReactNode;
};

/** Keeps a missing remote symbol from rendering a broken-image icon or collapsing its layout. */
export function ResilientImage({ src, alt = "", className, draggable, loading, fallback = null }: ResilientImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;

  if (failed) {
    return <span className={`inline-flex items-center justify-center ${className ?? ""}`} aria-hidden={alt ? undefined : true}>{fallback}</span>;
  }

  return <img src={src} alt={alt} className={className} draggable={draggable} loading={loading} onError={() => setFailedSrc(src)} />;
}
