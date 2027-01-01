/* 철수 바로 정리 — 사진 접수
   서버(Cloudflare Worker) 주소를 API_URL 에 넣으면 작동합니다. 비어 있으면 "준비 중"으로 표시됩니다. */
(() => {
  const API_URL = "https://cheolsu-assess.leelees83.workers.dev/api/submit";
  const MAX_IMAGES = 12, VIDEO_FRAMES = 8, MAX_SIDE = 1600, MIN_VIEWS = 5;

  const $ = (id) => document.getElementById(id);
  if (!$("as-go")) return;
  let images = [];

  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const status = (t) => ($("as-status").textContent = t);

  if (!API_URL) {
    $("as-drop").disabled = true;
    $("as-drop").textContent = "온라인 판정은 준비 중입니다 · 지금은 사진을 문자로 보내 주세요";
    return;
  }

  const toJpeg = (c) => new Promise((r) => c.toBlob(r, "image/jpeg", 0.82));
  const fit = (w, h) => { const s = Math.min(1, MAX_SIDE / Math.max(w, h)); return [Math.round(w * s), Math.round(h * s)]; };

  async function resizeImage(file) {
    const bmp = await createImageBitmap(file);
    const [w, h] = fit(bmp.width, bmp.height);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    c.getContext("2d").drawImage(bmp, 0, 0, w, h);
    return toJpeg(c);
  }

  // 동영상에서 고르게 장면을 뽑아 사진으로 바꾼다
  function framesFromVideo(file) {
    return new Promise((resolve, reject) => {
      const v = document.createElement("video");
      v.muted = true; v.playsInline = true; v.preload = "auto";
      v.src = URL.createObjectURL(file);
      v.onerror = () => reject(new Error("동영상을 읽지 못했습니다. 사진으로 올려 주세요."));
      v.onloadedmetadata = async () => {
        try {
          const out = [], d = v.duration;
          const [w, h] = fit(v.videoWidth, v.videoHeight);
          const c = document.createElement("canvas"); c.width = w; c.height = h;
          for (let i = 0; i < VIDEO_FRAMES; i++) {
            v.currentTime = d * (i + 0.5) / VIDEO_FRAMES;
            await new Promise((r) => (v.onseeked = r));
            c.getContext("2d").drawImage(v, 0, 0, w, h);
            out.push(await toJpeg(c));
          }
          URL.revokeObjectURL(v.src); resolve(out);
        } catch (e) { reject(e); }
      };
    });
  }

  function refresh() {
    const t = $("as-thumbs"); t.replaceChildren();
    images.forEach((b) => { const i = new Image(); i.alt = ""; i.src = URL.createObjectURL(b); t.append(i); });
    $("as-go").disabled = images.length === 0;
    status(images.length ? `사진 ${images.length}장 준비됨` + (images.length < MIN_VIEWS ? ` · ${MIN_VIEWS}장 이상이어야 판정할 수 있습니다` : "") : "");
  }

  $("as-drop").onclick = () => $("as-file").click();
  $("as-file").onchange = async (e) => {
    status("사진을 준비하는 중…");
    for (const f of e.target.files) {
      try {
        if (f.type.startsWith("video/")) images.push(...await framesFromVideo(f));
        else if (f.type.startsWith("image/")) images.push(await resizeImage(f));
      } catch (err) { status(err.message); }
    }
    images = images.slice(0, MAX_IMAGES);
    e.target.value = ""; refresh();
  };

  $("as-go").onclick = async () => {
    const area = Number($("as-area").value);
    const phone = $("as-phone").value.replace(/[^0-9]/g, "");
    if (!(area >= 3 && area <= 200)) { status("평수를 3~200 사이로 입력해 주세요."); $("as-area").focus(); return; }
    if (!/^01[016789][0-9]{7,8}$/.test(phone)) { status("판정서를 받으실 휴대폰 번호를 넣어 주세요."); $("as-phone").focus(); return; }
    if (images.length < MIN_VIEWS) { status(`사진을 ${MIN_VIEWS}장 이상 올려 주세요. 동영상도 됩니다.`); return; }
    if (!$("as-consent").checked) { status("개인정보 수집·이용에 동의해 주세요."); return; }
    const fd = new FormData();
    fd.append("area", String(area));
    fd.append("businessType", $("as-type").value);
    fd.append("name", ""); // 이름 입력칸 제거(2026-12-20 지시)
    fd.append("phone", phone);
    fd.append("tenantPhone", $("as-tenant").value.replace(/[^0-9]/g, ""));
    fd.append("consent", "yes");
    fd.append("thirdParty", $("as-thirdparty").checked ? "yes" : "no");
    fd.append("marketing", $("as-marketing").checked ? "yes" : "no");
    fd.append("website", $("as-hp").value);
    fd.append("floor", $("as-floor").value);
    fd.append("elevator", $("as-elevator").value);
    fd.append("scope", $("as-scope").value);
    fd.append("ref", sessionStorage.getItem("ref_code") || "");
    images.forEach((b, i) => fd.append("photos", b, `photo${i + 1}.jpg`));
    $("as-go").disabled = true; status("사진을 보내는 중… 30초 정도 걸립니다. 창을 닫지 말아 주세요.");
    try {
      const res = await fetch(API_URL, { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "접수하지 못했습니다. 문자로 사진을 보내 주세요.");
      const box = el("div");
      box.append(el("p", "접수됐습니다", "as-done"),
        el("p", `접수번호 ${data.id}`, "as-sub"),
        el("p", "협력업체 확인을 거쳐 영업시간 기준 30분 ~ 3시간 안에 판정서를 문자로 보내 드립니다.", "as-step"));
      $("as-out").replaceChildren(box);
      images = []; refresh(); status("");
      box.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) { status(err.message); $("as-go").disabled = false; }
  };
})();
