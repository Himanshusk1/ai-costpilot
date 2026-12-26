import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const routes = [
    "",
    "/discovery",
    "/calculator",
    "/intake",
    "/features",
    "/pricing",
    "/use-cases",
    "/docs",
    "/security",
    "/about",
    "/contact",
    "/alerts",
    "/privacy",
    "/terms",
    "/optimize/openai",
    "/optimize/claude",
    "/optimize/gemini",
    "/optimize/agency",
  ];

  return routes.map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date("2026-12-23"),
    changeFrequency: path === "" || path === "/pricing" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path === "/discovery" || path === "/calculator" ? 0.9 : 0.7,
  }));
}
