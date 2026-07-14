import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "댓글로 보는 진실 | 유튜브 영상 신뢰도 분석",
  description:
    "유튜브 영상 링크만 넣으면 댓글을 분석해 1~5점 신뢰도 점수와 사람들의 반응을 한눈에 보여줍니다.",
  keywords: ["유튜브", "댓글 분석", "팩트체크", "신뢰도", "영상 진위여부"],
  openGraph: {
    title: "댓글로 보는 진실",
    description: "유튜브 댓글을 분석해 영상의 신뢰도를 1~5점으로 알려드려요.",
    type: "website",
  },
  // 구글 서치 콘솔 / 네이버 서치어드바이저 소유 확인용 메타 태그.
  // 각 서비스에서 발급받은 값으로 바꿔 넣으면 됩니다. (README 참고)
  other: {
    "naver-site-verification": "REPLACE-WITH-NAVER-VERIFICATION-CODE",
  },
  verification: {
    google: "REPLACE-WITH-GOOGLE-VERIFICATION-CODE",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
