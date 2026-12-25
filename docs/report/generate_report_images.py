"""
Tự động render toàn bộ sơ đồ Mermaid trong báo cáo (02-chuong-2.md, 03-chuong-3.md)
thành ảnh PNG sắc nét 2x VÀ chụp ảnh màn hình thực tế từ hệ thống đang chạy (http://localhost:3100)
bằng Playwright + Microsoft Edge để nhúng trực tiếp vào file Word FINAL.
"""

import json
import os
import re
import time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

BASE_DIR = Path(__file__).resolve().parent
IMG_DIR = BASE_DIR / "images"
IMG_DIR.mkdir(parents=True, exist_ok=True)

EDGE_EXE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
FRONTEND_URL = "http://localhost:3100"
BACKEND_API = "http://localhost:4100/api/v1"


def extract_mermaid_blocks(md_files):
    blocks = []
    for fpath in md_files:
        text = fpath.read_text(encoding="utf-8")
        lines = text.splitlines()
        i = 0
        while i < len(lines):
            if lines[i].strip().startswith("```mermaid"):
                i += 1
                code = []
                while i < len(lines) and not lines[i].strip().startswith("```"):
                    code.append(lines[i])
                    i += 1
                blocks.append("\n".join(code))
            i += 1
    return blocks


def render_mermaid_diagrams(browser):
    md_files = [BASE_DIR / "02-chuong-2.md", BASE_DIR / "03-chuong-3.md"]
    blocks = extract_mermaid_blocks(md_files)
    print(f"Found {len(blocks)} Mermaid diagrams to render...")

    context = browser.new_context(viewport={"width": 1600, "height": 1200}, device_scale_factor=2)
    page = context.new_page()

    for idx, code in enumerate(blocks, start=1):
        out_path = IMG_DIR / f"diagram_{idx:02d}.png"
        safe_json = json.dumps(code)
        html = f"""<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body {{
      margin: 0;
      padding: 28px;
      background: #ffffff;
      font-family: 'Segoe UI', Arial, sans-serif;
      display: inline-block;
    }}
    #container {{
      display: inline-block;
      background: #ffffff;
    }}
  </style>
</head>
<body>
  <div id="container"></div>
  <script type="module">
    import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.esm.min.mjs';
    mermaid.initialize({{
      startOnLoad: false,
      theme: 'default',
      securityLevel: 'loose',
      themeVariables: {{ fontSize: '15px', fontFamily: 'Segoe UI, Arial, sans-serif' }},
      flowchart: {{ useMaxWidth: false, htmlLabels: true, nodeSpacing: 32, rankSpacing: 42 }},
      sequence: {{ useMaxWidth: false, actorMargin: 28, messageMargin: 28, boxMargin: 8 }},
      er: {{ useMaxWidth: false, layoutDirection: 'LR', entityPadding: 12, minEntityWidth: 90, fontSize: 13 }},
      class: {{ useMaxWidth: false }}
    }});
    const code = {safe_json};
    try {{
      const {{ svg }} = await mermaid.render('mmd_' + {idx}, code);
      document.getElementById('container').innerHTML = svg;
      window.__MERMAID_DONE__ = 'ok';
    }} catch (err) {{
      document.getElementById('container').innerText = 'MERMAID_ERR: ' + err.message;
      window.__MERMAID_DONE__ = 'err:' + err.message;
    }}
  </script>
</body>
</html>"""
        page.set_content(html, wait_until="networkidle")
        page.wait_for_function("() => Boolean(window.__MERMAID_DONE__)", timeout=25000)
        status = page.evaluate("() => window.__MERMAID_DONE__")
        elem = page.locator("#container")
        elem.screenshot(path=str(out_path))
        print(f"  [diagram_{idx:02d}.png] status={status} size={out_path.stat().st_size:,} bytes")

    context.close()


def login_and_get_storage(page, phone: str):
    page.goto(f"{FRONTEND_URL}/login", wait_until="networkidle")
    res = page.evaluate(
        """async ({ api, phone }) => {
            const r = await fetch(api + '/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone, password: 'Password@123' })
            });
            const json = await r.json();
            const payload = json.data || json;
            if (payload.accessToken) {
                localStorage.setItem('classo_access_token', payload.accessToken);
                localStorage.setItem('classo_user', JSON.stringify(payload.user || {}));
            }
            return Boolean(payload.accessToken);
        }""",
        {"api": BACKEND_API, "phone": phone},
    )
    return res


def stitch_horizontal(paths, out_path, gap=18, bg=(241, 245, 249)):
    imgs = [Image.open(p).convert("RGB") for p in paths if Path(p).exists()]
    if not imgs:
        return
    target_h = min(im.height for im in imgs)
    resized = []
    for im in imgs:
        w = int(round(im.width * target_h / im.height))
        resized.append(im.resize((w, target_h), Image.Resampling.LANCZOS))
    total_w = sum(im.width for im in resized) + gap * (len(resized) + 1)
    canvas = Image.new("RGB", (total_w, target_h + gap * 2), bg)
    x = gap
    for im in resized:
        canvas.paste(im, (x, gap))
        x += im.width + gap
    canvas.save(out_path)


def capture_ui_screenshots(browser):
    print("Capturing live Web UI screenshots from http://localhost:3100 ...")
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1.5)
    page = ctx.new_page()

    # 3.6 Login
    page.goto(f"{FRONTEND_URL}/login", wait_until="networkidle")
    page.wait_for_timeout(800)
    page.screenshot(path=str(IMG_DIR / "fig_3_6.png"))
    print("  [fig_3_6.png] /login")

    # Admin screenshots (0900000002)
    assert login_and_get_storage(page, "0900000002"), "Admin login failed"
    admin_routes = [
        ("/admin", "fig_3_7.png", 1200),
        ("/admin/classes", "fig_3_8.png", 1000),
        ("/admin/students/import", "fig_3_9.png", 1000),
        ("/admin/timetable", "fig_3_10.png", 1000),
        ("/admin/audit", "fig_3_11.png", 1000),
        ("/admin/rag", "fig_3_12.png", 1200),
        ("/admin/cameras", "fig_3_23.png", 1600),
    ]
    for route, fname, wait_ms in admin_routes:
        page.goto(f"{FRONTEND_URL}{route}", wait_until="networkidle")
        page.wait_for_timeout(wait_ms)
        page.screenshot(path=str(IMG_DIR / fname))
        print(f"  [{fname}] {route}")

    # 3.24 Admin Cameras -> AI Alert Tab (with real peak fight snapshot!)
    page.goto(f"{FRONTEND_URL}/admin/cameras", wait_until="networkidle")
    page.wait_for_timeout(1000)
    alert_tab = page.get_by_role("button", name=re.compile("Hộp thư Cảnh báo AI", re.I))
    if alert_tab.count() > 0:
        alert_tab.first.click()
        page.wait_for_timeout(1200)
    page.screenshot(path=str(IMG_DIR / "fig_3_24.png"))
    print("  [fig_3_24.png] /admin/cameras (AI Alert Tab)")

    # Teacher screenshots (0900000003)
    assert login_and_get_storage(page, "0900000003"), "Teacher login failed"
    teacher_routes = [
        ("/teacher/attendance", "fig_3_13.png", 1000),
        ("/teacher/leave-requests", "fig_3_14.png", 1000),
        ("/teacher/grades", "fig_3_15.png", 1000),
        ("/feed", "fig_3_19.png", 1000),
        ("/chat", "fig_3_20.png", 1000),
    ]
    for route, fname, wait_ms in teacher_routes:
        page.goto(f"{FRONTEND_URL}{route}", wait_until="networkidle")
        page.wait_for_timeout(wait_ms)
        page.screenshot(path=str(IMG_DIR / fname))
        print(f"  [{fname}] {route}")

    # Parent screenshots (0900000004)
    assert login_and_get_storage(page, "0900000004"), "Parent login failed"
    page.goto(f"{FRONTEND_URL}/parent", wait_until="networkidle")
    page.wait_for_timeout(1200)
    page.screenshot(path=str(IMG_DIR / "fig_3_16.png"))
    print("  [fig_3_16.png] /parent")

    page.goto(f"{FRONTEND_URL}/parent/grades", wait_until="networkidle")
    page.wait_for_timeout(1000)
    page.screenshot(path=str(IMG_DIR / "fig_3_17.png"))
    print("  [fig_3_17.png] /parent/grades")

    # 3.25 Composite: /parent/tuition + /parent/medications
    tmp_tuition = IMG_DIR / "_tmp_tuition.png"
    tmp_meds = IMG_DIR / "_tmp_meds.png"
    page.goto(f"{FRONTEND_URL}/parent/tuition", wait_until="networkidle")
    page.wait_for_timeout(1000)
    page.screenshot(path=str(tmp_tuition))
    page.goto(f"{FRONTEND_URL}/parent/medications", wait_until="networkidle")
    page.wait_for_timeout(1000)
    page.screenshot(path=str(tmp_meds))
    stitch_horizontal([tmp_tuition, tmp_meds], IMG_DIR / "fig_3_25.png")
    tmp_tuition.unlink(missing_ok=True)
    tmp_meds.unlink(missing_ok=True)
    print("  [fig_3_25.png] /parent/tuition + /parent/medications composite")

    # Student screenshot (0900000005)
    assert login_and_get_storage(page, "0900000005"), "Student login failed"
    page.goto(f"{FRONTEND_URL}/student", wait_until="networkidle")
    page.wait_for_timeout(1200)
    page.screenshot(path=str(IMG_DIR / "fig_3_18.png"))
    print("  [fig_3_18.png] /student")

    ctx.close()

    # Mobile responsive composites (390x844) for fig_3_21 & fig_3_22
    mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    mpage = mctx.new_page()

    m1, m2, m3 = IMG_DIR / "_m1.png", IMG_DIR / "_m2.png", IMG_DIR / "_m3.png"
    mpage.goto(f"{FRONTEND_URL}/login", wait_until="networkidle")
    mpage.wait_for_timeout(600)
    mpage.screenshot(path=str(m1))
    assert login_and_get_storage(mpage, "0900000004")
    mpage.goto(f"{FRONTEND_URL}/parent", wait_until="networkidle")
    mpage.wait_for_timeout(1000)
    mpage.screenshot(path=str(m2))
    mpage.goto(f"{FRONTEND_URL}/parent/grades", wait_until="networkidle")
    mpage.wait_for_timeout(1000)
    mpage.screenshot(path=str(m3))
    stitch_horizontal([m1, m2, m3], IMG_DIR / "fig_3_21.png")
    print("  [fig_3_21.png] Mobile composite 1 (Login + Home + Grades)")

    m4, m5, m6 = IMG_DIR / "_m4.png", IMG_DIR / "_m5.png", IMG_DIR / "_m6.png"
    mpage.goto(f"{FRONTEND_URL}/parent/meals", wait_until="networkidle")
    mpage.wait_for_timeout(1000)
    mpage.screenshot(path=str(m4))
    mpage.goto(f"{FRONTEND_URL}/parent/consents", wait_until="networkidle")
    mpage.wait_for_timeout(1000)
    mpage.screenshot(path=str(m5))
    mpage.goto(f"{FRONTEND_URL}/parent/weekly-digest", wait_until="networkidle")
    mpage.wait_for_timeout(1000)
    mpage.screenshot(path=str(m6))
    stitch_horizontal([m4, m5, m6], IMG_DIR / "fig_3_22.png")
    print("  [fig_3_22.png] Mobile composite 2 (Meals + Consents + Weekly Digest)")

    for tmp in [m1, m2, m3, m4, m5, m6]:
        tmp.unlink(missing_ok=True)
    mctx.close()


def main():
    import sys
    diagrams_only = "--diagrams-only" in sys.argv
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=EDGE_EXE, headless=True)
        try:
            render_mermaid_diagrams(browser)
            if not diagrams_only:
                capture_ui_screenshots(browser)
        finally:
            browser.close()
    print("ALL REPORT IMAGES GENERATED SUCCESSFULLY!")


if __name__ == "__main__":
    main()
