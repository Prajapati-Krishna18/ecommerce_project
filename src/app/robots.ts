import type { MetadataRoute } from "next";

function getSiteOrigin(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.AUTH_URL?.trim() ||
    process.env.NEXTAUTH_URL?.trim() ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
}

export default function robots(): MetadataRoute.Robots {
  const origin = getSiteOrigin();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/products", "/categories", "/about", "/contact", "/terms"],
        disallow: [
          "/admin",
          "/admin/",
          "/account",
          "/account/",
          "/orders",
          "/orders/",
          "/checkout",
          "/cart",
          "/wishlist",
          "/notifications",
          "/login",
          "/register",
          "/api/",
        ],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  };
}
