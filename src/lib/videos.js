import classificationNnThumb from "../../assets/classification_nn.jpg";
import lrNGdThumb from "../../assets/lr_n_gd.png";
import ragThumb from "../../assets/rag.png";
import rawVideos from "../data/videos.json";

const THUMBNAILS = {
  classification_nn: classificationNnThumb,
  lr_n_gd: lrNGdThumb,
  rag: ragThumb,
};

export function getVideos() {
  return rawVideos.map((video) => ({
    ...video,
    watchUrl: `https://www.youtube.com/watch?v=${video.youtubeId}`,
    thumbnail: THUMBNAILS[video.thumbnailKey] || null,
  }));
}
