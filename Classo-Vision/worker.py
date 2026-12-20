"""
Classo-Vision FastAPI Edge Service
- Đọc luồng RTSP tách luồng chống trễ (Queue maxsize=1).
- Hỗ trợ phân tích video file test (`POST /analyze-video`) chạy đủ 2 tầng (YOLO11-pose + Gemini Vision)
  và tự động đẩy cảnh báo về Classo-Backend (`POST /api/v1/cameras/ai-events`).
"""

from __future__ import annotations

import os
import queue
import threading
import time
from typing import Any, Dict, Optional

import cv2
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from detector_stage1 import Stage1Config, process_video_stage1
from verifier_stage2 import push_event_to_classo_backend, verify_clip_with_gemini

load_dotenv()

app = FastAPI(
    title="Classo-Vision AI Safety Service (2-Stage)",
    description="YOLO11-pose + BoT-SORT + Face Blur NĐ 13/2023 + Gemini Vision Stage 2",
    version="1.0.0",
)


class RtspLatestFrameReader:
    """Thread riêng liên tục đọc RTSP và ghi đè vào Queue(maxsize=1) để tránh tích tụ độ trễ."""

    def __init__(self, rtsp_url: str):
        self.rtsp_url = rtsp_url
        self.q: "queue.Queue[Any]" = queue.Queue(maxsize=1)
        self._stop = threading.Event()
        self._thread: Optional[threading.Thread] = None

    def start(self) -> None:
        self._thread = threading.Thread(target=self._run, daemon=True)
        self._thread.start()

    def _run(self) -> None:
        cap = cv2.VideoCapture(self.rtsp_url)
        while not self._stop.is_set():
            ret, frame = cap.read()
            if not ret:
                time.sleep(1.0)
                cap.release()
                cap = cv2.VideoCapture(self.rtsp_url)
                continue
            if self.q.full():
                try:
                    self.q.get_nowait()
                except queue.Empty:
                    pass
            self.q.put(frame)
        cap.release()

    def read_latest(self, timeout: float = 2.0):
        return self.q.get(timeout=timeout)

    def stop(self) -> None:
        self._stop.set()
        if self._thread:
            self._thread.join(timeout=2.0)


class AnalyzeVideoRequest(BaseModel):
    camera_id: str
    video_path: str
    zone_type: str = "CLASSROOM"
    out_dir: str = "./output"
    run_stage2: bool = True
    push_to_backend: bool = True


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "service": "classo-vision",
        "backend_url": os.getenv("CLASSO_BACKEND_URL", "http://localhost:4100/api/v1"),
    }


@app.post("/analyze-video")
def analyze_video(req: AnalyzeVideoRequest) -> Dict[str, Any]:
    if not os.path.exists(req.video_path):
        raise HTTPException(status_code=404, detail=f"Không tìm thấy video: {req.video_path}")

    cfg = Stage1Config.for_zone(req.zone_type)
    stage1_res = process_video_stage1(req.video_path, req.out_dir, cfg=cfg)

    verified_events = []
    for ev in stage1_res["events"]:
        s2 = (
            verify_clip_with_gemini(ev["clip_path"])
            if req.run_stage2
            else {"is_incident": True, "category": "STAGE1_ONLY", "severity": "MEDIUM", "reason_vi": "Chỉ chạy Tầng 1."}
        )
        pushed = None
        if req.push_to_backend and s2.get("is_incident", False):
            try:
                pushed = push_event_to_classo_backend(req.camera_id, ev, s2)
            except Exception as err:
                pushed = {"error": str(err)}
        verified_events.append({"stage1": ev, "stage2": s2, "backend_push": pushed})

    return {
        "camera_id": req.camera_id,
        "processed_frames": stage1_res["processed_frames"],
        "elapsed_sec": stage1_res["elapsed_sec"],
        "annotated_video": stage1_res["annotated_video"],
        "total_stage1_events": len(stage1_res["events"]),
        "verified_events": verified_events,
    }
