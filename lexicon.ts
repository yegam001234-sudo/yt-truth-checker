/**
 * 댓글의 "신뢰도(진위)" 신호를 감지하기 위한 키워드 사전.
 * 점수 스케일: 1(거짓/조작 의혹 강함) ~ 5(사실/신뢰 확인 강함), 3은 중립.
 *
 * 이 사전은 무료로 동작하는 기본(휴리스틱) 분석기에서 사용된다.
 * ANTHROPIC_API_KEY가 설정되어 있으면 scorer.ts가 LLM 분석으로 자동 전환한다.
 */

export const TRUST_STRONG = [
  "사실입니다",
  "사실이네요",
  "사실로 밝혀",
  "제가 직접 확인",
  "제가 그쪽 사람인데",
  "제가 현장에",
  "실제로 겪",
  "실제 경험",
  "출처 확실",
  "출처 첨부",
  "팩트체크 완료",
  "공식 발표",
  "뉴스에도 나왔",
  "기사 링크",
  "confirmed true",
  "fact checked",
  "verified true",
  "i was there",
  "official statement",
];

export const TRUST_WEAK = [
  "맞는 말",
  "맞말",
  "정확한 정보",
  "정확한 지적",
  "동의합니다",
  "공감합니다",
  "저도 그렇게 들었",
  "저도 알고 있",
  "믿을만하",
  "신뢰가 가",
  "설득력 있",
  "true",
  "accurate",
  "makes sense",
  "this is correct",
  "agree with this",
];

export const DISTRUST_STRONG = [
  "가짜뉴스",
  "가짜 뉴스",
  "조작된",
  "조작이",
  "허위사실",
  "허위 정보",
  "거짓말이",
  "거짓 정보",
  "날조",
  "왜곡보도",
  "선동입니다",
  "사기입니다",
  "사기극",
  "짜고 치는",
  "각본",
  "연출된 영상",
  "합성 영상",
  "딥페이크",
  "fake news",
  "this is fake",
  "staged video",
  "deepfake",
  "hoax",
  "debunked",
  "completely false",
];

export const DISTRUST_WEAK = [
  "믿기 힘드",
  "믿을 수가 없",
  "낚시성",
  "낚시 제목",
  "과장된",
  "과장이 심",
  "왜곡된",
  "편집된 것 같",
  "짜깁기",
  "출처가 없",
  "출처 어디",
  "출처 있나요",
  "근거가 없",
  "이거 진짜야",
  "이거 진짜임",
  "misleading",
  "clickbait",
  "exaggerated",
  "no source",
  "sounds fake",
  "doubt this",
];

export const UNCERTAIN = [
  "진짜인가요",
  "진짜에요",
  "정말인가요",
  "사실인가요",
  "확실한가요",
  "잘 모르겠",
  "글쎄요",
  "반신반의",
  "is this real",
  "is this true",
  "not sure if true",
];

export function countMatches(text: string, list: string[]): number {
  const lower = text.toLowerCase();
  let count = 0;
  for (const kw of list) {
    if (lower.includes(kw.toLowerCase())) count++;
  }
  return count;
}
