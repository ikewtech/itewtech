"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";

type OptimizedStoreImageProps = Omit<ImageProps, "src" | "unoptimized"> & {
  src: string;
};

const publicSupabaseImage =
  /^https:\/\/(?:[a-z0-9-]+\.)+supabase\.co\/storage\/v1\/object\/public\//i;

export default function OptimizedStoreImage({
  src,
  alt,
  onError,
  ...props
}: OptimizedStoreImageProps) {
  const [fallbackSrc, setFallbackSrc] = useState<string | null>(null);
  const useOriginal = fallbackSrc === src;

  return (
    <Image
      {...props}
      src={src}
      alt={alt}
      unoptimized={useOriginal}
      onError={(event) => {
        // The browser can reach public Storage even when the server optimizer
        // rejects a DNS64 address. Retry the public original once.
        if (!useOriginal && publicSupabaseImage.test(src)) {
          setFallbackSrc(src);
          return;
        }
        onError?.(event);
      }}
    />
  );
}
