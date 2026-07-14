export interface YoutubeComment {
  id: string;
  text: string;
  author: string;
  likeCount: number;
  publishedAt: string;
}

export interface VideoMeta {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  commentCount: number;
}

/** 다양한 형태의 유튜브 URL(및 순수 ID)에서 videoId를 추출한다. */
export function extractVideoId(input: string): string | null {
  const trimmed = input.trim();

  // 이미 11자리 videoId만 붙여넣은 경우
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      const id = url.pathname.slice(1).split("/")[0];
      return id || null;
    }

    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      if (url.pathname === "/watch") {
        return url.searchParams.get("v");
      }
      const shortsMatch = url.pathname.match(/\/shorts\/([a-zA-Z0-9_-]{11})/);
      if (shortsMatch) return shortsMatch[1];
      const embedMatch = url.pathname.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
      if (embedMatch) return embedMatch[1];
    }
  } catch {
    // URL 파싱 실패 시 아래에서 null 반환
  }

  return null;
}

class YoutubeApiError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export { YoutubeApiError };

async function ytFetch(url: string) {
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok) {
    const reason = data?.error?.errors?.[0]?.reason ?? data?.error?.status ?? "unknown";
    if (reason === "commentsDisabled") {
      throw new YoutubeApiError("COMMENTS_DISABLED", "이 영상은 댓글이 비활성화되어 있어요.");
    }
    if (res.status === 403) {
      throw new YoutubeApiError(
        "QUOTA_OR_KEY",
        "유튜브 API 키가 유효하지 않거나 일일 할당량을 초과했어요."
      );
    }
    if (res.status === 404) {
      throw new YoutubeApiError("NOT_FOUND", "영상을 찾을 수 없어요. 링크를 확인해주세요.");
    }
    throw new YoutubeApiError("UNKNOWN", `유튜브 API 오류: ${reason}`);
  }
  return data;
}

export async function getVideoMeta(videoId: string, apiKey: string): Promise<VideoMeta> {
  const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${videoId}&key=${apiKey}`;
  const data = await ytFetch(url);
  const item = data.items?.[0];
  if (!item) {
    throw new YoutubeApiError("NOT_FOUND", "영상을 찾을 수 없어요. 링크를 확인해주세요.");
  }
  return {
    videoId,
    title: item.snippet.title,
    channelTitle: item.snippet.channelTitle,
    thumbnail:
      item.snippet.thumbnails?.medium?.url ?? item.snippet.thumbnails?.default?.url ?? "",
    commentCount: Number(item.statistics?.commentCount ?? 0),
  };
}

/**
 * 인기순으로 최대 maxResults개의 최상위 댓글을 가져온다.
 * (대댓글은 제외 — 전체 여론의 대표성을 위해 최상위 댓글만 사용)
 */
export async function fetchTopComments(
  videoId: string,
  apiKey: string,
  maxResults = 150
): Promise<YoutubeComment[]> {
  const comments: YoutubeComment[] = [];
  let pageToken = "";

  while (comments.length < maxResults) {
    const url =
      `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${videoId}` +
      `&order=relevance&maxResults=100&textFormat=plainText&key=${apiKey}` +
      (pageToken ? `&pageToken=${pageToken}` : "");

    const data = await ytFetch(url);

    for (const item of data.items ?? []) {
      const top = item.snippet.topLevelComment.snippet;
      comments.push({
        id: item.id,
        text: top.textDisplay,
        author: top.authorDisplayName,
        likeCount: top.likeCount ?? 0,
        publishedAt: top.publishedAt,
      });
      if (comments.length >= maxResults) break;
    }

    pageToken = data.nextPageToken;
    if (!pageToken) break;
  }

  return comments;
}
