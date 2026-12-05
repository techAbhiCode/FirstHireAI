import dotenv from "dotenv";
dotenv.config();
import axios from "axios";

const BASE_URL = "https://www.googleapis.com/youtube/v3/search";

const fallbackYoutubeSearch = (topic) => ({
  title: `${topic} tutorial`,
  channel: "YouTube Search",
  url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${topic} tutorial`)}`,
});

const searchVideo = async (topic) => {
  if (!process.env.YOUTUBE_API_KEY) {
    return fallbackYoutubeSearch(topic);
  }

  try {
    // 1. Search Virtual Code first
    let query = `Virtual Code ${topic}`;

    let { data } = await axios.get(BASE_URL, {
      params: {
        key: process.env.YOUTUBE_API_KEY,
        part: "snippet",
        q: query,
        maxResults: 1,
        type: "video",
      },
    });

    if (data?.items?.length > 0) {
      const video = data.items[0];
      if (
        video?.snippet?.channelTitle
          ?.toLowerCase()
          .includes("virtual code")
      ) {
        return {
          title: video.snippet.title,
          channel: video.snippet.channelTitle,
          url: `https://www.youtube.com/watch?v=${video.id.videoId}`,
        };
      }
    }

    // 2. General Search
    query = `${topic} tutorial`;

    ({ data } = await axios.get(BASE_URL, {
      params: {
        key: process.env.YOUTUBE_API_KEY,
        part: "snippet",
        q: query,
        maxResults: 1,
        type: "video",
      },
    }));

    if (data?.items?.length > 0) {
      const video = data.items[0];
      return {
        title: video.snippet.title,
        channel: video.snippet.channelTitle,
        url: `https://www.youtube.com/watch?v=${video.id.videoId}`,
      };
    }

    return fallbackYoutubeSearch(topic);
  } catch (error) {
    console.log(error?.message || error);
    return fallbackYoutubeSearch(topic);
  }
};

export default searchVideo;
