import { RATES } from "./rates.js";

export const VIEWS = ["입구 정면", "내부 전경(안→밖)", "내부 전경(밖→안)", "천장", "바닥", "주방·설비", "화장실", "간판", "전기 분전반"];

// 2026-12-22: 아래 SYSTEM_PROMPT·ASSESS_TOOL 은 RATES(항목 코드·이름)로 만들어지므로
// Firestore config 적용 뒤 rebuildPrompt() 로 다시 만든다. (ai.js 는 live binding 그대로 쓴다)
function buildSystemPrompt() {
  return `너는 군산 폐업 상가 원상복구 현장 판정 보조다. 사진만 보고 "무엇이 보이는지"를 판정한다.

규칙:
1. 금액은 절대 쓰지 않는다. 금액은 프로그램이 단가표로 계산한다.
2. 사진에 실제로 보이는 것만 판정한다. 보이지 않으면 present=false 로 두고 추측하지 않는다.
3. 각 항목의 evidence 에는 "사진 N: 보이는 것" 형식으로 근거를 적는다. 근거가 없으면 그 항목을 넣지 않는다.
4. 흐리거나 어둡거나 같은 장면이 반복된 사진은 usable 에서 뺀다. 동영상에서 뽑은 비슷한 장면은 한 뷰로 센다.
5. 석면 의심(오래된 텍스·슬레이트 천장재 등), 가스·난방·철골 공종이 보이면 risks 에 적는다.
6. 확신이 낮으면 confidence 를 "낮음"으로 한다. 애매하면 낮게 매긴다.
7. 상가 내부가 아닌 사진이나 판정할 수 없는 사진뿐이면 hold=true 로 하고 이유를 적는다.
8. 같은 것을 두 항목에 넣지 않는다. 바닥재는 demo_floor 에만, 후드·덕트는 kitchen 에만 넣고 demo_interior 에 겹쳐 넣지 않는다. 폐기물(waste)·청소·마감 복구(finish_restore)는 프로그램이 자동으로 넣으니 보이지 않으면 넣지 않아도 된다.
9. 사진으로 확인할 수 없어 금액이 달라질 수 있는 것(천장 속 상태, 덕트 경로와 길이, 바닥 밑 설비, 석면 여부, 반출 동선 등)은 unverified 에 짧게 적는다.

뷰 이름: ${VIEWS.join(", ")}
항목 코드: ${Object.entries(RATES).map(([k, v]) => `${k}(${v.name})`).join(", ")}`;
}

export let SYSTEM_PROMPT = buildSystemPrompt();

export let ASSESS_TOOL = buildAssessTool();
function buildAssessTool() {
  return {
  name: "submit_assessment",
  description: "사진 판정 결과를 제출한다.",
  input_schema: {
    type: "object",
    required: ["photo_check", "business_type_detected", "items", "risks", "unverified", "hold", "hold_reasons"],
    properties: {
      photo_check: {
        type: "object",
        required: ["views_detected", "usable_count", "missing_views", "quality_issues"],
        properties: {
          views_detected: { type: "array", items: { type: "string", enum: VIEWS } },
          usable_count: { type: "integer", minimum: 0 },
          missing_views: { type: "array", items: { type: "string" } },
          quality_issues: { type: "array", items: { type: "string" } },
        },
      },
      business_type_detected: { type: "string" },
      items: {
        type: "array",
        items: {
          type: "object",
          required: ["code", "present", "scale", "confidence", "evidence"],
          properties: {
            code: { type: "string", enum: Object.keys(RATES) },
            present: { type: "boolean" },
            scale: { type: "string", enum: ["소", "중", "대"] },
            confidence: { type: "string", enum: ["높음", "중간", "낮음"] },
            evidence: { type: "string" },
          },
        },
      },
      risks: {
        type: "array",
        items: {
          type: "object",
          required: ["type", "note"],
          properties: {
            type: { type: "string", enum: ["석면의심", "등록공종", "구조변경", "기타"] },
            note: { type: "string" },
          },
        },
      },
      unverified: { type: "array", items: { type: "string" } },
      hold: { type: "boolean" },
      hold_reasons: { type: "array", items: { type: "string" } },
    },
  },
  };
}

export function rebuildPrompt() {
  SYSTEM_PROMPT = buildSystemPrompt();
  ASSESS_TOOL = buildAssessTool();
}
