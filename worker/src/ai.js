import { SYSTEM_PROMPT, ASSESS_TOOL } from "./prompt.js";

// Cloudflare Workers AI (무료 하루 10,000 뉴런) — 서버 안에서 바로 돈다. 키 필요 없음.
export const MODEL = "@cf/qwen/qwen3.8-27b";

function toBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function parseJson(txt) {
  const s = String(txt || "").trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  return JSON.parse(a >= 0 && b > a ? s.slice(a, b + 1) : s);
}

// photos: [{buf, type}] → 판정 결과(JSON) 또는 예외
export async function assessPhotos(env, photos, { area, businessType, floor, elevator, scope }) {
  if (!env.AI) throw new Error("AI 바인딩 없음");
  const content = [{ type: "text", text: `고객 입력 — 업종: ${businessType || "미입력"} / 평수: ${area}평 / 층: ${floor || "미입력"} / 승강기: ${elevator || "미입력"} / 원하는 범위: ${scope || "철거"}.` }];
  photos.forEach((p, i) => {
    content.push({ type: "text", text: `사진 ${i + 1}` });
    content.push({ type: "image_url", image_url: { url: `data:${p.type};base64,${toBase64(p.buf)}` } });
  });
  content.push({ type: "text", text: "위 사진을 판정해 submit_assessment 형식의 JSON 하나만 답해." });

  const res = await env.AI.run(MODEL, {
    messages: [{ role: "system", content: SYSTEM_PROMPT }, { role: "user", content }],
    max_tokens: 3000,
    response_format: { type: "json_schema", json_schema: { name: "submit_assessment", schema: ASSESS_TOOL.input_schema } },
    chat_template_kwargs: { enable_thinking: false },
  });
  const raw = res?.response ?? res?.choices?.[0]?.message?.content ?? res?.result ?? res;
  const out = typeof raw === "string" ? parseJson(raw) : raw;
  if (!out || typeof out !== "object" || !out.photo_check) throw new Error("AI 응답에 판정 결과 없음");
  return out;
}
