import { NextRequest, NextResponse } from "next/server";
import { extractVideoId, fetchTopComments, getVideoMeta, YoutubeApiError } from "@/lib/youtube";
import { analyzeComments } from "@/lib/scorer";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "서버에 YOUTUBE_API_KEY가 설정되어 있지 않아요. .env 파일에 키를 추가한 뒤 다시 배포해주세요.",
      },
      { status: 500 }
    );
  }

  let body: { url?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청이에요." }, { status: 400 });
  }

  const rawUrl = body.url?.trim();
  if (!rawUrl) {
    return NextResponse.json({ error: "유튜브 링크를 입력해주세요." }, { status: 400 });
  }

  const videoId = extractVideoId(rawUrl);
  if (!videoId) {
    return NextResponse.json(
      { error: "유효한 유튜브 영상 링크가 아니에요. 링크를 다시 확인해주세요." },
      { status: 400 }
    );
  }

  try {
    const meta = await getVideoMeta(videoId, apiKey);
    const comments = await fetchTopComments(videoId, apiKey, 150);

    if (comments.length === 0) {
      return NextResponse.json(
        { error: "분석할 댓글이 없어요. 댓글이 달린 다른 영상으로 시도해주세요." },
        { status: 400 }
      );
    }

    const analysis = await analyzeComments(comments);

    return NextResponse.json({ meta, analysis });
  } catch (err) {
    if (err instanceof YoutubeApiError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json(
      { error: "분석 중 오류가 발생했어요. 잠시 후 다시 시도해주세요." },
      { status: 500 }
    );
  }
}
