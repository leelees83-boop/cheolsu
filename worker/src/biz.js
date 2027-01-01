// 견적서·판정서 머리말에 쓰는 사업자(공급자) 정보.
// 지금 확인된 것은 상호(브랜드명) 하나뿐이다. 대표자·사업자등록번호·사업장 주소·연락처는
// 홈페이지 푸터(cheolsu-baro-jeongni/index.html)에도 "자리"로만 비어 있어 채우지 못했다.
// 값이 정해지면 이 파일만 고치면 두 견적서에 함께 반영된다.
export const BUSINESS = {
  name: "철수 바로 정리",
  tagline: "군산 상가 폐업 정리 · 원상복구 판정",
  owner: "",   // 대표자명 (미확인)
  regNo: "",   // 사업자등록번호 (미확인)
  address: "", // 사업장 주소 (미확인)
  phone: "",   // 연락처 — env.PHONE 이 있으면 그 값을 쓴다
  email: "",
  fine: "철거·운반·시공은 등록·허가를 갖춘 협력사 이름으로 진행합니다. 폐기물은 허가받은 처리업체에 위탁합니다.",
};

export const businessFor = (env = {}) => ({ ...BUSINESS, phone: env.PHONE || BUSINESS.phone });

// 견적서 계산 규칙: 단가는 만 원, 부가세 별도
export const QUOTE_TERMS = [
  "금액 단위는 만 원이며 부가세는 별도입니다.",
  "사진으로 본 내용을 기준으로 한 예상 범위이며, 현장 확인 뒤 최종 금액이 정해집니다.",
  "‘조정’은 항목 합계 상한에서 협의분을 덜어 낸 금액입니다.",
  "표시 단가는 반올림 값이라 수량 × 단가와 줄 금액이 몇 만 원 차이 날 수 있습니다.",
];

// 업체용은 조정 줄이 없으니 그 안내만 뺀다
export const CONTRACTOR_TERMS = QUOTE_TERMS.filter((t) => !t.startsWith("‘조정’"));
