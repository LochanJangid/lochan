import rawData from "../data/playlists.json";
import { getVideos } from "./videos";

function formatTotalDuration(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export function getPlaylists() {
  const allVideos = getVideos();
  const byId = new Map(allVideos.map((v) => [v.youtubeId, v]));

  return rawData.playlists.map((pl) => {
    const videos = pl.videoIds.map((id) => byId.get(id)).filter(Boolean);
    const totalSeconds = videos.reduce(
      (sum, v) => sum + (v.durationSeconds || 0),
      0
    );
    const totalChapters = videos.reduce(
      (sum, v) => sum + (v.chapters?.length || 0),
      0
    );
    const totalNotebooks = videos.reduce(
      (sum, v) => sum + (v.notebooks?.length || (v.notebookUrl ? 1 : 0)),
      0
    );

    return {
      ...pl,
      videos,
      coverThumbnail: videos[videos.length - 1]?.thumbnail || null,
      totalSeconds,
      totalDurationLabel: formatTotalDuration(totalSeconds),
      totalChapters,
      totalNotebooks,
      href: `/playlists/${pl.slug}`,
    };
  });
}

export function getPlaylistBySlug(slug) {
  return getPlaylists().find((p) => p.slug === slug) || null;
}

export function getComingNext() {
  return rawData.comingNext || [];
}

export function getPlaylistSlugForVideo(youtubeId) {
  const found = rawData.playlists.find((p) => p.videoIds.includes(youtubeId));
  return found ? { slug: found.slug, title: found.title } : null;
}
