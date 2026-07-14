"use client";

import { useState } from "react";

interface ScoredComment {
  id: string;
  text: string;
  author: string;
  likeCount: number;
  score: number;
  reason: string;
}

interface AnalysisResult {
  average: number;
  totalAnalyzed: number;
  distribution: Record<"1" | "2" | "3" | "4" | "5", number>;
  topTrusted: ScoredComment[];
  topDistrusted: ScoredComment[];
  mostUncertain: ScoredComment[];
  engine: "llm" | "heuristic";
}

interface VideoMeta {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  commentCount: number;
}

const BAR_COLORS: Record<number, string> = {
  1: "#e63946",
  2: "#f4845f",
  3: "#c9c9c9",
  4: "#7bc67e",
  5: "#2fa84f",
};

function scoreColor(score: number) {
  if (score >= 4.5) return "#2fa84f";
  if (score >= 3.5) return "#7bc67e";
  if (score >= 2.5) return "#c9c9c9";
  if (score >= 1.5) return "#f4845f";
  return "#e63946";
}

function scoreLabel(score: number) {
  if (score >= 4.5) return "매우 신뢰할 만함";
  if (score >= 3.5) return "대체로 신뢰할 만함";
  if (score >= 2.5) return "의견 갈림 / 중립";
  if (score >= 1.5) return "신뢰도 낮음, 의심 많음";
  return "신뢰도 매우 낮음, 조작 의혹 많음";
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<VideoMeta | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim() || loading) return;

    setLoading(true);
    setError(null);
    setMeta(null);
    setAnalysis(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "알 수 없는 오류가 발생했어요.");
        return;
      }

      setMeta(data.meta);
      setAnalysis(data.analysis);
    } catch {
      setError("네트워크 오류가 발생했어요. 잠시 후 다시 시도해주세요.");
    } finally {
      setLoading(false);
    }
  }

  const maxCount = analysis
    ? Math.max(...Object.values(analysis.distribution))
    : 1;

  return (
    <main className="container">
      <div className="hero">
        <h1>댓글로 보는 진실</h1>
        <p>
          유튜브 영상 링크를 넣으면 댓글 여론을 분석해
          <br />
          1~5점 신뢰도 점수로 알려드려요.
        </p>
      </div>

      <form className="search-box" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="유튜브 영상 링크를 붙여넣으세요 (예: https://youtube.com/watch?v=...)"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button type="submit" disabled={loading}>
          {loading ? "분석 중..." : "분석하기"}
        </button>
      </form>

      {error && <div className="error-box">{error}</div>}
      {loading && (
        <div className="loading">댓글을 가져와 분석하고 있어요. 잠시만 기다려주세요...</div>
      )}

      {analysis && meta && (
        <div className="result">
          <div className="score-card">
            <div>
              <div className="score-number" style={{ color: scoreColor(analysis.average) }}>
                {analysis.average.toFixed(1)}
              </div>
              <div className="score-label">/ 5.0</div>
            </div>
            <div className="score-desc">
              <h2>{scoreLabel(analysis.average)}</h2>
              <p>
                &ldquo;{meta.title}&rdquo; ({meta.channelTitle})
                <br />
                댓글 {analysis.totalAnalyzed}개 분석 · 분석 엔진:{" "}
                {analysis.engine === "llm" ? "AI 정밀 분석" : "키워드 기반 기본 분석"}
              </p>
            </div>
          </div>

          <div className="bars">
            {[5, 4, 3, 2, 1].map((n) => {
              const count = analysis.distribution[String(n) as "1" | "2" | "3" | "4" | "5"];
              const pct = maxCount > 0 ? (count / maxCount) * 100 : 0;
              return (
                <div className="bar-row" key={n}>
                  <div className="bar-label">{n}점</div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${pct}%`, background: BAR_COLORS[n] }}
                    />
                  </div>
                  <div className="bar-count">{count}</div>
                </div>
              );
            })}
          </div>

          {analysis.topTrusted.length > 0 && (
            <>
              <div className="section-title">🟢 신뢰를 뒷받침하는 댓글</div>
              {analysis.topTrusted.map((c) => (
                <CommentCard key={c.id} c={c} />
              ))}
            </>
          )}

          {analysis.topDistrusted.length > 0 && (
            <>
              <div className="section-title">🔴 의심/조작 의혹을 제기하는 댓글</div>
              {analysis.topDistrusted.map((c) => (
                <CommentCard key={c.id} c={c} />
              ))}
            </>
          )}

          {analysis.mostUncertain.length > 0 && (
            <>
              <div className="section-title">⚪ 반응이 갈리는 댓글</div>
              {analysis.mostUncertain.map((c) => (
                <CommentCard key={c.id} c={c} />
              ))}
            </>
          )}

          <div className="footer-note">
            이 점수는 댓글 여론을 키워드/AI로 분석한 참고 지표이며, 사실 여부를 공식적으로
            증명하는 것은 아니에요. 중요한 사안은 반드시 공신력 있는 출처로 교차 확인하세요.
          </div>
        </div>
      )}
    </main>
  );
}

function CommentCard({ c }: { c: ScoredComment }) {
  return (
    <div className="comment-card">
      <div className="comment-meta">
        <span>
          {c.author} · 👍 {c.likeCount}
        </span>
        <span className="pill" style={{ background: scoreColor(c.score), color: "#111" }}>
          {c.score.toFixed(1)}점
        </span>
      </div>
      <div className="comment-text">{c.text}</div>
    </div>
  );
}
