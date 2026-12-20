"""
Classo-Vision — Tầng 2: Xác minh Sự kiện bằng Gemini Vision Contact Sheet (6 frame đã làm mờ mặt NĐ 13)
và đẩy cảnh báo tự động về Classo-Backend (`POST /api/v1/cameras/ai-events`).
"""

from __future__ import annotations

import base64
import json
import os
import re
from typing import Any, Dict, List, Optional

import cv2
import httpx
import numpy as np


def build_contact_sheet(clip_path: str, num_frames: int = 6, tile_w: int = 480) -> bytes:
    """
    Lấy đều 6 frame từ clip sự kiện (đã được làm mờ khuôn mặt ở Tầng 1)
    và ghép thành 1 lưới ảnh 3x2 (JPEG) để gửi đúng 1 API call sang Gemini Vision.
    """
    cap = cv2.VideoCapture(clip_path)
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    if total <= 0:
        cap.release()
        raise RuntimeError(f"Clip trống hoặc không đọc được: {clip_path}")

    indices = np.linspace(0, max(0, total - 1), num=min(num_frames, total), dtype=int)
    tiles: List[np.ndarray] = []

    for idx in indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(idx))
        ret, frame = cap.read()
        if not ret:
            continue
        h, w = frame.shape[:2]
        tile_h = int(round(h * tile_w / max(1, w)))
        resized = cv2.resize(frame, (tile_w, tile_h))
        cv2.putText(
            resized, f"Frame #{int(idx)}", (10, 24),
            cv2.FONT_HERSHEY_SIMPLEX, 0.65, (0, 255, 255), 2, cv2.LINE_AA,
        )
        tiles.append(resized)
    cap.release()

    if not tiles:
        raise RuntimeError("Không trích xuất được frame nào cho Contact Sheet.")

    while len(tiles) < 6:
        tiles.append(tiles[-1].copy())

    th, tw = tiles[0].shape[:2]
    tiles = [cv2.resize(t, (tw, th)) for t in tiles[:6]]
    row1 = np.hstack(tiles[0:3])
    row2 = np.hstack(tiles[3:6])
    grid = np.vstack([row1, row2])

    ok, buf = cv2.imencode(".jpg", grid, [int(cv2.IMWRITE_JPEG_QUALITY), 85])
    if not ok:
        raise RuntimeError("Không mã hóa được ảnh Contact Sheet.")
    return buf.tobytes()


def verify_clip_with_gemini(
    clip_path: str,
    api_key: Optional[str] = None,
    model: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Gửi ảnh lưới 3x2 sang Gemini Vision để phân biệt:
    - Ẩu đả / xô đẩy thật (FIGHT / PUSHING)
    - Té ngã (FALL)
    - Đùa giỡn / khoác vai / đập tay (PLAYFUL)
    - Sinh hoạt bình thường (NORMAL)
    """
    key = (api_key or os.getenv("GEMINI_API_KEY") or "").strip()
    if not key:
        return {
            "is_incident": True,
            "category": "UNVERIFIED",
            "severity": "MEDIUM",
            "confidence": 0.6,
            "reason_vi": "Chưa cấu hình GEMINI_API_KEY — giữ nguyên cảnh báo từ Tầng 1 (YOLO11-pose).",
        }

    jpg_bytes = build_contact_sheet(clip_path)
    b64_img = base64.b64encode(jpg_bytes).decode("utf-8")

    prompt = (
        "Bạn là hệ thống giám sát an toàn học đường cấp Tiểu học (6-11 tuổi). "
        "Ảnh đính kèm là 6 khung hình liên tiếp (từ trái sang phải, trên xuống dưới, khuôn mặt trẻ đã được làm mờ để bảo mật). "
        "Hãy phân tích xem đây là sự cố xô xát/đánh nhau/đẩy ngã THẬT hay chỉ là học sinh đùa giỡn nhẹ/khoác vai/bình thường.\n"
        "BẮT BUỘC trả về DUY NHẤT 1 JSON hợp lệ (không markdown) theo định dạng:\n"
        '{"is_incident": true/false, "category": "FIGHT|PUSHING|FALL|PLAYFUL|NORMAL", '
        '"severity": "LOW|MEDIUM|HIGH", "confidence": 0.0-1.0, "reason_vi": "Mô tả ngắn gọn 1 câu tiếng Việt"}'
    )

    candidate_models = [
        model or os.getenv("GEMINI_VISION_MODEL") or "gemini-3.5-flash-lite",
        "gemini-2.5-flash-lite",
        "gemini-2.0-flash",
    ]

    for m in dict.fromkeys(candidate_models):
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={key}"
        payload = {
            "contents": [
                {
                    "role": "user",
                    "parts": [
                        {"text": prompt},
                        {"inlineData": {"mimeType": "image/jpeg", "data": b64_img}},
                    ],
                }
            ],
            "generationConfig": {"temperature": 0.1, "maxOutputTokens": 260},
        }
        try:
            with httpx.Client(timeout=25.0) as client:
                res = client.post(url, json=payload)
            if res.status_code != 200:
                continue
            data = res.json()
            raw_text = "".join(
                p.get("text", "")
                for p in data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
            ).strip()
            match = re.search(r"\{.*\}", raw_text, re.DOTALL)
            if match:
                parsed = json.loads(match.group(0))
                return {
                    "is_incident": bool(parsed.get("is_incident", False)),
                    "category": str(parsed.get("category", "NORMAL")).upper(),
                    "severity": str(parsed.get("severity", "LOW")).upper(),
                    "confidence": float(parsed.get("confidence", 0.7)),
                    "reason_vi": str(parsed.get("reason_vi", "")),
                    "model": m,
                }
        except Exception:
            continue

    return {
        "is_incident": True,
        "category": "UNVERIFIED",
        "severity": "MEDIUM",
        "confidence": 0.55,
        "reason_vi": "Tầng 2 tạm thời bận — chuyển thẳng cảnh báo Tầng 1 lên Ban Giám Hiệu.",
    }


def push_event_to_classo_backend(
    camera_id: str,
    stage1_event: Dict[str, Any],
    stage2_result: Dict[str, Any],
    backend_url: Optional[str] = None,
    vision_secret: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Đẩy sự kiện đã xác minh về Classo-Backend (`POST /api/v1/cameras/ai-events`)
    để lưu PostgreSQL + AuditLog + nổ cảnh báo Socket.io realtime trên `/admin/cameras`.
    """
    base_url = (backend_url or os.getenv("CLASSO_BACKEND_URL") or "http://localhost:4100/api/v1").rstrip("/")
    secret = vision_secret or os.getenv("CLASSO_VISION_SECRET") or "classo_vision_local_secret_2026"

    payload = {
        "cameraId": camera_id,
        "eventType": stage1_event.get("event_type", "FIGHT_SUSPECTED"),
        "severity": stage2_result.get("severity", "MEDIUM"),
        "stage1Score": stage1_event.get("stage1_score", 0.8),
        "peakArmSpeed": stage1_event.get("peak_arm_speed"),
        "maxPairIou": stage1_event.get("max_pair_iou"),
        "trackIds": stage1_event.get("track_ids", []),
        "stage2Verified": bool(stage2_result.get("is_incident", False)),
        "stage2Category": stage2_result.get("category", "UNVERIFIED"),
        "stage2Reason": stage2_result.get("reason_vi", ""),
        "clipUrl": stage1_event.get("clip_path", ""),
        "thumbnailUrl": stage1_event.get("snapshot_path", ""),
    }

    with httpx.Client(timeout=15.0) as client:
        res = client.post(
            f"{base_url}/cameras/ai-events",
            json=payload,
            headers={"X-Vision-Secret": secret},
        )
        res.raise_for_status()
        return res.json()
