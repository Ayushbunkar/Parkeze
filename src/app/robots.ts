import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://parkeazy.app";
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/explore",
          "/list-your-parking",
          "/solutions/",
          "/how-it-works",
          "/pricing",
          "/cities",
          "/about",
          "/contact",
          "/faq",
          "/help",
          "/legal",
        ],
        disallow: [
          "/api/",
          "/admin",
          "/provider",
          "/attendant",
          "/customer/account",
          "/onboarding",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
