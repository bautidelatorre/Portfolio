"use client";

import { useEffect } from "react";

export function OpenNiche({ slug }: { slug: string }) {
  useEffect(() => {
    window.location.replace(`/#niche/${slug}`);
  }, [slug]);
  return null;
}
