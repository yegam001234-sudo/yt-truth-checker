import { YoutubeComment } from "./youtube";
import {
  TRUST_STRONG,
  TRUST_WEAK,
  DISTRUST_STRONG,
  DISTRUST_WEAK,
  UNCERTAIN,
  countMatches,
} from "./lexicon";

export interface ScoredComment extends YoutubeComment {
  score: number; // 1~5, 소수점 가능
  reason: string;
}

export interface AnalysisResult {
  average: number; // 1~5
  totalAnalyzed: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
  topTrusted: ScoredComment[];
  topDistrusted: ScoredComment[];
  mostUncertain: ScoredComment[];
  engine: "llm" | "heuristic";
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

/** 무료 기본 분석기: 키워드 매칭 기반 점수화 (API 키 없이 항상 동작) */
function scoreOneHeuristic(text: string): { score: number; reason: string } {
  let score = 3;
  const hits: string[] = [];

  const strongTrust = countMatches(text, TRUST_STRONG);
  const weakTrust = countMatches(text, TRUST_WEAK);
  const strongDistrust = countMatches(text, DISTRUST_STRONG);
  const weakDistrust = countMatches(text, DISTRUST_WEAK);
  const uncertain = countMatches(text, UNCERTAIN);

  if (strongTrust > 0) {
    score += 1.5 * strongTrust;
    hits.push("강한 신뢰 신호");
  }
  if (weakTrust > 0) {
    score += 0.6 * weakTrust;
    hits.push("신뢰 신호");
  }
  if (strongDistrust > 0) {
    score -= 1.5 * strongDistrust;
    hits.push("강한 불신/조작 의혹 신호");
  }
  if (weakDistrust > 0) {
    score -= 0.6 * weakDistrust;
    hits.push("의심/회의 신호");
  }
  if (uncertain > 0) {
    score -= 0.2 * uncertain;
    hits.push("불확실성 표현");
  }

  score = clamp(score, 1, 5);

  return {
    score,
    reason: hits.length ? hits.join(", ") : "특별한 신뢰/불신 신호 없음(중립)",
  };
}

function heuristicScoreAll(comments: YoutubeComment[]): ScoredComment[] {
  return comments.map((c) => {
    const { score, reason } = scoreOneHeuristic(c.text);
    return { ...c, score, reason };
  });
}

/** ANTHROPIC_API_KEY가 있을 때 사용하는 고급 분석기 (배치 단위 호출) */
async function llmScoreAll(
  comments: YoutubeComment[],
  apiKey: string
): Promise<ScoredComment[]> {
  const batchSize = 25;
  const results: ScoredComment[] = [];

  for (let i = 0; i < comments.length; i += batchSize) {
    const batch = comments.slice(i, i + batchSize);
    const numbered = batch
      .map((c, idx) => `${idx + 1}. ${c.text.slice(0, 500).replace(/\n/g, " ")}`)
      .join("\n");

    const prompt = `다음은 어떤 유튜브 영상에 달린 댓글 목록이다. 각 댓글이 "영상 내용이 사실/신뢰할 만하다"고 말하는지, 아니면 "가짜/조작/과장이다"라고 의심하는지를 근거로 1~5점 신뢰도 점수를 매겨라.
5 = 사실/신뢰를 강하게 뒷받침, 3 = 중립/무관한 내용, 1 = 가짜/조작이라는 의심을 강하게 표현.
반드시 JSON 배열만 출력하라. 형식: [{"i":1,"score":3.5,"reason":"짧은 이유"}, ...]

댓글 목록:
${numbered}`;

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-3-5-haiku-20241022",
        max_tokens: 2000,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!res.ok) {
      // LLM 실패 시 이 배치는 휴리스틱으로 대체 (전체 분석이 중단되지 않도록)
      results.push(...heuristicScoreAll(batch));
      continue;
    }

    const data = await res.json();
    const textOut: string = data?.content?.[0]?.text ?? "[]";

    try {
      const jsonMatch = textOut.match(/\[[\s\S]*\]/);
      const parsed: { i: number; score: number; reason: string }[] = JSON.parse(
        jsonMatch ? jsonMatch[0] : textOut
      );
      for (const item of batch) {
        const found = parsed.find((p) => p.i === batch.indexOf(item) + 1);
        results.push({
          ...item,
          score: found ? clamp(Number(found.score), 1, 5) : 3,
          reason: found?.reason ?? "분석 실패(중립 처리)",
        });
      }
    } catch {
      results.push(...heuristicScoreAll(batch));
    }
  }

  return results;
}

function bucketOf(score: number): 1 | 2 | 3 | 4 | 5 {
  return clamp(Math.round(score), 1, 5) as 1 | 2 | 3 | 4 | 5;
}

export async function analyzeComments(
  comments: YoutubeComment[]
): Promise<AnalysisResult> {
  const llmKey = process.env.ANTHROPIC_API_KEY;
  const engine: "llm" | "heuristic" = llmKey ? "llm" : "heuristic";

  const scored = llmKey
    ? await llmScoreAll(comments, llmKey)
    : heuristicScoreAll(comments);

  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  let weightedSum = 0;
  let weightTotal = 0;

  for (const c of scored) {
    distribution[bucketOf(c.score)]++;
    const weight = Math.log2(c.likeCount + 2); // 좋아요 많은 댓글에 약간 더 가중치
    weightedSum += c.score * weight;
    weightTotal += weight;
  }

  const average = weightTotal > 0 ? weightedSum / weightTotal : 3;

  const sortedByLikes = [...scored].sort((a, b) => b.likeCount - a.likeCount);
  const topTrusted = [...scored]
    .filter((c) => c.score >= 4)
    .sort((a, b) => b.score - a.score || b.likeCount - a.likeCount)
    .slice(0, 3);
  const topDistrusted = [...scored]
    .filter((c) => c.score <= 2)
    .sort((a, b) => a.score - b.score || b.likeCount - a.likeCount)
    .slice(0, 3);
  const mostUncertain = sortedByLikes
    .filter((c) => c.score > 2.5 && c.score < 3.5)
    .slice(0, 2);

  return {
    average: Math.round(average * 10) / 10,
    totalAnalyzed: scored.length,
    distribution,
    topTrusted,
    topDistrusted,
    mostUncertain,
    engine,
  };
}
