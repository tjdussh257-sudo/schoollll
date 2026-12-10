import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import { z } from "zod";

const DistItemSchema = z.object({
  name: z.string(),
  count: z.number(),
  ratio: z.number(),
});

const ScopeMetricsSchema = z.object({
  courseCount: z.number(),
  departmentCount: z.number(),
  totalCapacity: z.number(),
  enrollmentRateText: z.string(),
  overCapacityCount: z.number(),
  foreignYCount: z.number(),
  foreignYRatio: z.number(),
  foreignNCount: z.number(),
  foreignUnknownCount: z.number(),
  categoryDist: z.array(DistItemSchema),
  areaDist: z.array(DistItemSchema),
  classTypeDist: z.array(DistItemSchema),
  creditDist: z.array(DistItemSchema),
  professorTop8: z.array(z.object({ professor: z.string(), courseCount: z.number() })),
  scheduleConfirmedCount: z.number(),
  scheduleUnconfirmedCount: z.number(),
  subGroupTop: z.array(DistItemSchema),
});

const RequestSchema = z.object({
  semester: z.string(),
  scopeType: z.enum(["all", "college", "department"]),
  scopeLabel: z.string(),
  appliedFiltersText: z.string(),
  hasNarrowingFilter: z.boolean(),
  metrics: ScopeMetricsSchema,
  comparisonLabel: z.string().nullable(),
  comparisonMetrics: ScopeMetricsSchema.nullable(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: "잘못된 분석 요청 형식입니다." },
        { status: 400 }
      );
    }

    const {
      semester,
      scopeType,
      scopeLabel,
      appliedFiltersText,
      hasNarrowingFilter,
      metrics,
      comparisonLabel,
      comparisonMetrics,
    } = parsed.data;

    const formatDist = (items: Array<{ name: string; count: number; ratio: number }>) =>
      items.length > 0
        ? items.map((i) => `${i.name}: ${i.count}건(${i.ratio}%)`).join(", ")
        : "집계 불가";

    const prompt = `당신은 대학교 교과목 개설 및 수강 현황 분석 전문가입니다.
아래 사전 계산된 정확한 지표만 사용하여 해석 문장을 작성하세요. 숫자를 새로 계산하거나 임의로 추정하지 마세요.

[분석 조건]
- 기준 학기: ${semester}
- 분석 범위: ${scopeLabel} (${scopeType === "all" ? "전체 대학(원)" : scopeType === "college" ? "특정 대학(원)" : "특정 학과(부)"})
- 적용 필터: ${appliedFiltersText}
- 조회 강좌 수(고유 학수번호 기준): ${metrics.courseCount}건
${hasNarrowingFilter ? "※ 주의: 특정 학점·원어강의 등 세부 필터가 이미 적용된 상태이므로, 이 결과를 해당 대학·학과 전체의 특징처럼 해석하지 마세요." : ""}

[사전 계산 지표]
- 개설 학과(부) 수: ${metrics.departmentCount}개
- 총 정원: ${metrics.totalCapacity}명
- 정원 대비 수강률(정원>0 유효 강좌): ${metrics.enrollmentRateText} (정원 초과 강좌: ${metrics.overCapacityCount}건)
- 원어강의(Y): ${metrics.foreignYCount}건(${metrics.foreignYRatio}%), 비원어(N): ${metrics.foreignNCount}건, 미확인: ${metrics.foreignUnknownCount}건
- 이수구분: ${formatDist(metrics.categoryDist)}
- 이수영역(상위): ${formatDist(metrics.areaDist)}
- 수업유형: ${formatDist(metrics.classTypeDist)}
- 학점 구성(강좌 수 비율): ${formatDist(metrics.creditDist)}
- 담당교수 Top 8(기관 제외): ${metrics.professorTop8.map((p) => `${p.professor}(${p.courseCount}건)`).join(", ") || "집계 불가"}
- 요일·시간대 확인 강좌: ${metrics.scheduleConfirmedCount}건 / 미확인·자리표시: ${metrics.scheduleUnconfirmedCount}건
- 하위 그룹(${scopeType === "all" ? "대학별" : "학과별"}) 규모: ${formatDist(metrics.subGroupTop)}

${
  comparisonLabel && comparisonMetrics
    ? `[비교 기준: ${comparisonLabel}]
${scopeType === "department" ? "※ 참고: 소속 대학 전체 집계에는 현재 선택한 학과가 포함되어 있습니다." : ""}
- 비교 대상 강좌 수: ${comparisonMetrics.courseCount}건
- 비교 대상 정원 대비 수강률: ${comparisonMetrics.enrollmentRateText}
- 비교 대상 원어강의(Y) 비율: ${comparisonMetrics.foreignYRatio}%
- 비교 대상 이수구분: ${formatDist(comparisonMetrics.categoryDist)}`
    : ""
}

[작성 규칙]
1. 반드시 다음 4개 섹션 순서로 작성하세요:
   ### 1. 핵심 요약
   ### 2. 주요 지표
   ### 3. 범위별 비교
   ### 4. 확인할 사항
2. 핵심 요약은 3문장 이내로 작성하세요.
3. 주요 관찰에는 건수·비율·비교 기준(분모)을 함께 제시하고, 근거 데이터가 없으면 '집계 불가'로 표시하세요.
4. 비율 차이는 반드시 퍼센트포인트(%p)로 표시하세요.
5. 단일 학기 자료이므로 전 학기 대비 변화를 추정하지 말고, 정원 초과의 원인·수업의 질·수강 수요를 단정하지 마세요.`;

    const result = await generateText({
      model: google("gemini-3.1-flash-lite-preview"),
      prompt,
    });

    return Response.json({
      text: result.text,
      model: "Gemini 3.1 Flash-Lite",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "AI 모델 호출 중 오류가 발생했습니다.";
    return Response.json(
      { error: `Gemini 3.1 Flash-Lite 호출 실패: ${message}` },
      { status: 500 }
    );
  }
}
