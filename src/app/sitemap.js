import { getPlaylists } from "../lib/playlists";
import { SITE_URL } from "../lib/siteConfig";

export default function sitemap() {
  const playlists = getPlaylists();

  const routes = [
    { path: "", changeFrequency: "weekly", priority: 1.0 },
    ...playlists.map((pl) => ({
      path: `/playlists/${pl.slug}`,
      changeFrequency: "weekly",
      priority: 0.9,
    })),
    { path: "/lab", changeFrequency: "monthly", priority: 0.9 },
    { path: "/concept-check", changeFrequency: "monthly", priority: 0.9 },
    { path: "/discussions", changeFrequency: "weekly", priority: 0.8 },
    { path: "/recruiters", changeFrequency: "monthly", priority: 0.8 },
    { path: "/profile", changeFrequency: "monthly", priority: 0.6 },
    { path: "/verify", changeFrequency: "monthly", priority: 0.6 },
    { path: "/terms", changeFrequency: "yearly", priority: 0.4 },
  ];

  const now = new Date();
  return routes.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
