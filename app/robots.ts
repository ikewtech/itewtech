import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/admin/login$", "/admin/login?"],
      disallow: ["/admin$", "/admin/", "/admin?"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
