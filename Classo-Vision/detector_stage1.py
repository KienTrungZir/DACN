"""
Classo-Vision — Tầng 1: Phát hiện Xô xát & Té ngã Thời gian thực cho Trường Tiểu học
Lõi: YOLO11-pose + BoT-SORT/ByteTrack + Luật động học chuẩn hóa + Face Blur 0ms (Nghị định 13/2023/NĐ-CP)

Các nâng cấp chuyên biệt cho học sinh Tiểu học (6–11 tuổi):
1. torso_scale = shoulder_width * 2.8 khi học sinh ngồi bàn bị che nửa thân dưới (chống phóng đại arm_spd).
2. cond_fall kiểm tra thêm vận tốc rơi dọc của đầu/vai (vy_head) để tránh nhầm cúi nhặt bút / buộc dây giày.
3. Zero-cost Face Blur bằng chính 5 khớp đầu (kp[0..4]) của YOLO11-pose trước khi lưu clip & gửi Tầng 2.
4. Profile ngưỡng động theo loại khu vực (CLASSROOM / HALLWAY / PLAYGROUND / GATE / CANTEEN).
"""

from __future__ import annotations

import json
import math
import os
import time
from collections import defaultdict, deque
from dataclasses import dataclass, field
from typing import Any, Callable, Dict, List, Optional

import cv2
import numpy as np
import torch
from ultralytics import YOLO

ARM_JOINTS = (7, 8, 9, 10)   # COCO: 7,8 = khuỷu tay; 9,10 = cổ tay
HEAD_JOINTS = (0, 1, 2, 3, 4) # COCO: mũi, mắt trái/phải, tai trái/phải
SKELETON = [
    (5, 6), (5, 7), (7, 9), (6, 8), (8, 10),
    (5, 11), (6, 12), (11, 12), (11, 13), (13, 15), (12, 14), (14, 16),
]

ZONE_PROFILES: Dict[str, Dict[str, float]] = {
    "CLASSROOM": {"arm_speed_thr": 2.4, "pair_dist_thr": 0.85, "pair_iou_thr": 0.08, "min_hit_sec": 0.45},
    "HALLWAY": {"arm_speed_thr": 2.1, "pair_dist_thr": 1.00, "pair_iou_thr": 0.05, "min_hit_sec": 0.35},
    "PLAYGROUND": {"arm_speed_thr": 2.8, "pair_dist_thr": 1.05, "pair_iou_thr": 0.06, "min_hit_sec": 0.50},
    "GATE": {"arm_speed_thr": 2.5, "pair_dist_thr": 1.00, "pair_iou_thr": 0.05, "min_hit_sec": 0.40},
    "CANTEEN": {"arm_speed_thr": 2.3, "pair_dist_thr": 0.90, "pair_iou_thr": 0.06, "min_hit_sec": 0.45},
}


@dataclass
class Stage1Config:
    pose_model: str = "yolo11s-pose.pt"
    tracker: str = "botsort.yaml"
    img_size: int = 800
    vid_stride: int = 2
    det_conf: float = 0.30
    det_iou: float = 0.50
    kp_conf: float = 0.35
    min_person_h: int = 45
    zone_type: str = "CLASSROOM"
    arm_speed_thr: float = 2.4
    pair_dist_thr: float = 0.85
    pair_iou_thr: float = 0.08
    window_sec: float = 1.0
    min_hit_sec: float = 0.45
    pre_event_sec: float = 1.5
    post_event_sec: float = 1.5
    cooldown_sec: float = 2.5
    max_clip_sec: float = 10.0
    blur_faces: bool = True

    @classmethod
    def for_zone(cls, zone_type: str, **overrides: Any) -> "Stage1Config":
        profile = ZONE_PROFILES.get(zone_type.upper(), ZONE_PROFILES["CLASSROOM"])
        merged = {**profile, "zone_type": zone_type.upper(), **overrides}
        return cls(**merged)


def box_iou(a: np.ndarray, b: np.ndarray) -> float:
    ix1, iy1 = max(float(a[0]), float(b[0])), max(float(a[1]), float(b[1]))
    ix2, iy2 = min(float(a[2]), float(b[2])), min(float(a[3]), float(b[3]))
    inter = max(0.0, ix2 - ix1) * max(0.0, iy2 - iy1)
    if inter <= 0.0:
        return 0.0
    aa = max(1.0, (float(a[2]) - float(a[0])) * (float(a[3]) - float(a[1])))
    ab = max(1.0, (float(b[2]) - float(b[0])) * (float(b[3]) - float(b[1])))
    return inter / (aa + ab - inter)


def limb_hits_box(kpts_a: np.ndarray, box_b: np.ndarray, scale_b: float, kp_conf: float) -> bool:
    pad = 0.15 * scale_b
    x1, y1, x2, y2 = float(box_b[0]) - pad, float(box_b[1]) - pad, float(box_b[2]) + pad, float(box_b[3]) + pad
    for j in ARM_JOINTS:
        if kpts_a[j, 2] >= kp_conf and x1 <= kpts_a[j, 0] <= x2 and y1 <= kpts_a[j, 1] <= y2:
            return True
    return False


def compute_normalized_scale(box: np.ndarray, kpts: np.ndarray, kp_conf: float) -> float:
    """
    Chuẩn hóa theo cơ thể kết hợp torso_scale:
    Khi học sinh ngồi bàn (hông/gối bị che), chiều cao box giảm 50% -> dùng độ rộng vai * 2.8 để chống phóng đại vận tốc tay.
    """
    bw = float(box[2] - box[0])
    bh = float(box[3] - box[1])
    torso_scale = 0.0
    if kpts[5, 2] >= kp_conf and kpts[6, 2] >= kp_conf:
        shoulder_w = math.hypot(float(kpts[5, 0] - kpts[6, 0]), float(kpts[5, 1] - kpts[6, 1]))
        torso_scale = shoulder_w * 2.8
    return max(bw, bh, torso_scale, 25.0)


def blur_faces_from_pose(frame: np.ndarray, kpts_all: np.ndarray, kp_conf: float) -> np.ndarray:
    """
    Zero-cost Face Blur (Nghị định 13/2023/NĐ-CP):
    Dùng chính 5 khớp đầu (mũi, mắt, tai) của YOLO11-pose để làm mờ khuôn mặt trẻ em, không tốn thêm model nhận diện mặt.
    """
    h_img, w_img = frame.shape[:2]
    for kpts in kpts_all:
        pts = [(float(kpts[j, 0]), float(kpts[j, 1])) for j in HEAD_JOINTS if kpts[j, 2] >= kp_conf]
        if not pts:
            continue
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        span = max(max(xs) - min(xs), max(ys) - min(ys), 18.0)
        pad = int(span * 0.85)
        x1 = max(0, int(min(xs)) - pad)
        y1 = max(0, int(min(ys)) - pad)
        x2 = min(w_img, int(max(xs)) + pad)
        y2 = min(h_img, int(max(ys)) + pad)
        if x2 - x1 >= 8 and y2 - y1 >= 8:
            roi = frame[y1:y2, x1:x2]
            k = max(15, ((min(x2 - x1, y2 - y1) // 3) | 1))
            frame[y1:y2, x1:x2] = cv2.GaussianBlur(roi, (k, k), 0)
    return frame


def resize_max_w(img: np.ndarray, max_w: int = 960) -> np.ndarray:
    h, w = img.shape[:2]
    if w <= max_w:
        return img.copy()
    nh = int(round(h * max_w / w))
    return cv2.resize(img, (max_w, nh))


def write_clip(frames_list: List[np.ndarray], path: str, out_fps: float) -> None:
    if not frames_list:
        return
    h, w = frames_list[0].shape[:2]
    wr = cv2.VideoWriter(path, cv2.VideoWriter_fourcc(*"mp4v"), max(1.0, out_fps), (w, h))
    for fr in frames_list:
        wr.write(fr)
    wr.release()


def process_video_stage1(
    vid_path: str,
    out_dir: str,
    cfg: Optional[Stage1Config] = None,
    on_event: Optional[Callable[[Dict[str, Any]], None]] = None,
) -> Dict[str, Any]:
    cfg = cfg or Stage1Config()
    os.makedirs(out_dir, exist_ok=True)
    device = 0 if torch.cuda.is_available() else "cpu"

    cap = cv2.VideoCapture(vid_path)
    if not cap.isOpened():
        raise RuntimeError(f"Không mở được nguồn video: {vid_path}")

    fps = cap.get(cv2.CAP_PROP_FPS)
    fps = 25.0 if (not fps or np.isnan(fps) or fps <= 1) else float(fps)
    eff_fps = max(1.0, fps / max(1, cfg.vid_stride))
    w, h = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

    base = os.path.splitext(os.path.basename(vid_path))[0]
    ev_dir = os.path.join(out_dir, f"events_{base}")
    os.makedirs(ev_dir, exist_ok=True)
    annotated_out = os.path.join(out_dir, f"annotated_{base}.mp4")
    writer = cv2.VideoWriter(annotated_out, cv2.VideoWriter_fourcc(*"mp4v"), eff_fps, (w, h))

    model = YOLO(cfg.pose_model)

    hist: Dict[int, deque] = defaultdict(lambda: deque(maxlen=max(10, int(eff_fps * 1.5) + 4)))
    last_seen: Dict[int, float] = {}
    hit_win: deque = deque(maxlen=max(3, int(round(eff_fps * cfg.window_sec))))
    min_hits = max(2, int(round(eff_fps * cfg.min_hit_sec)))
    pre_buf: deque = deque(maxlen=max(2, int(round(eff_fps * cfg.pre_event_sec))))
    max_clip_frames = max(10, int(round(eff_fps * cfg.max_clip_sec)))

    events: List[Dict[str, Any]] = []
    ev_active = False
    ev_frames: List[np.ndarray] = []
    ev_ids: set = set()
    ev_type = "FIGHT_SUSPECTED"
    ev_start_sec, ev_last_alert, ev_peak_spd, ev_max_iou = 0.0, -999.0, 0.0, 0.0
    ev_peak_frame: Optional[np.ndarray] = None
    last_ev_end = -999.0

    frame_idx, done, t0 = 0, 0, time.time()

    def finalize_event(end_sec: float) -> None:
        nonlocal ev_active, ev_frames, ev_ids, last_ev_end, ev_peak_spd, ev_max_iou, ev_type, ev_peak_frame
        ev_idx = len(events) + 1
        clip_p = os.path.join(ev_dir, f"event_{ev_idx:02d}_t{int(ev_start_sec)}s.mp4")
        snap_p = os.path.join(ev_dir, f"event_{ev_idx:02d}_peak.jpg")
        write_clip(ev_frames, clip_p, eff_fps)
        if ev_peak_frame is not None:
            cv2.imwrite(snap_p, ev_peak_frame, [int(cv2.IMWRITE_JPEG_QUALITY), 90])
        elif ev_frames:
            cv2.imwrite(snap_p, ev_frames[len(ev_frames) // 2], [int(cv2.IMWRITE_JPEG_QUALITY), 90])
        else:
            snap_p = ""
        event_obj = {
            "event_id": ev_idx,
            "event_type": ev_type,
            "start_sec": round(ev_start_sec, 2),
            "end_sec": round(end_sec, 2),
            "track_ids": sorted(int(x) for x in ev_ids),
            "peak_arm_speed": round(ev_peak_spd, 2),
            "max_pair_iou": round(ev_max_iou, 3),
            "stage1_score": round(min(0.99, 0.55 + 0.12 * ev_peak_spd), 2),
            "clip_path": clip_p,
            "snapshot_path": snap_p,
        }
        events.append(event_obj)
        if on_event:
            on_event(event_obj)
        ev_active, ev_frames, ev_ids = False, [], set()
        ev_peak_spd, ev_max_iou, ev_type, ev_peak_frame = 0.0, 0.0, "FIGHT_SUSPECTED", None
        last_ev_end = end_sec

    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                break
            if frame_idx % max(1, cfg.vid_stride) != 0:
                frame_idx += 1
                continue

            cur_sec = frame_idx / fps
            res = model.track(
                frame,
                persist=True,
                tracker=cfg.tracker,
                imgsz=cfg.img_size,
                conf=cfg.det_conf,
                iou=cfg.det_iou,
                device=device,
                verbose=False,
            )[0]

            out = frame.copy()
            persons = []

            if res.boxes is not None and res.boxes.id is not None and res.keypoints is not None:
                xyxy = res.boxes.xyxy.cpu().numpy()
                tids = res.boxes.id.cpu().numpy().astype(int)
                kpts_all = res.keypoints.data.cpu().numpy()

                if cfg.blur_faces and kpts_all.ndim == 3 and kpts_all.shape[2] >= 3:
                    out = blur_faces_from_pose(out, kpts_all, cfg.kp_conf)

                if len(xyxy) == len(tids) == len(kpts_all) and kpts_all.ndim == 3 and kpts_all.shape[2] >= 3:
                    for box, tid, kpts in zip(xyxy, tids, kpts_all):
                        bw, bh = float(box[2] - box[0]), float(box[3] - box[1])
                        if bh < cfg.min_person_h:
                            continue
                        cx, cy = 0.5 * float(box[0] + box[2]), 0.5 * float(box[1] + box[3])
                        scale = compute_normalized_scale(box, kpts, cfg.kp_conf)
                        ar = bh / max(1.0, bw)

                        head_ys = [float(kpts[j, 1]) for j in HEAD_JOINTS if kpts[j, 2] >= cfg.kp_conf]
                        head_y = float(np.mean(head_ys)) if head_ys else float(box[1]) + 0.15 * bh

                        arm_spd = 0.0
                        vy_head = 0.0
                        if hist[tid]:
                            pf, pt, pcx, pcy, pscale, _, phead_y, pkpts = hist[tid][-1]
                            dt = cur_sec - pt
                            if 0 < dt <= 0.5 and (frame_idx - pf) <= cfg.vid_stride * 3:
                                ref_s = max(scale, pscale)
                                vy_head = (head_y - phead_y) / (ref_s * dt)
                                for j in ARM_JOINTS:
                                    if kpts[j, 2] >= cfg.kp_conf and pkpts[j, 2] >= cfg.kp_conf:
                                        dx = (kpts[j, 0] - pkpts[j, 0]) - (cx - pcx)
                                        dy = (kpts[j, 1] - pkpts[j, 1]) - (cy - pcy)
                                        arm_spd = max(arm_spd, math.hypot(dx, dy) / (ref_s * dt))

                        # Nâng cấp cond_fall: yêu cầu có vận tốc rơi đầu/vai đột ngột để tránh nhầm cúi nhặt bút
                        ref_ars = [rec[5] for rec in hist[tid] if 0.35 <= (cur_sec - rec[1]) <= 1.2]
                        falling = bool(
                            ref_ars
                            and max(ref_ars) >= 1.35
                            and ar < 0.60 * max(ref_ars)
                            and ar < 1.15
                            and vy_head >= 0.9
                        )

                        hist[tid].append((frame_idx, cur_sec, cx, cy, scale, ar, head_y, kpts))
                        last_seen[tid] = cur_sec
                        persons.append({
                            "id": tid, "box": box, "cx": cx, "cy": cy,
                            "scale": scale, "kpts": kpts, "spd": arm_spd, "fall": falling,
                        })

            sus_pairs, involved = [], set()
            frame_peak_spd, frame_max_iou = 0.0, 0.0
            frame_has_fall = False

            for i in range(len(persons)):
                for j in range(i + 1, len(persons)):
                    pa, pb = persons[i], persons[j]
                    iou = box_iou(pa["box"], pb["box"])
                    dist_n = math.hypot(pa["cx"] - pb["cx"], pa["cy"] - pb["cy"]) / (
                        0.5 * (pa["scale"] + pb["scale"])
                    )
                    if not (iou >= cfg.pair_iou_thr or dist_n <= cfg.pair_dist_thr):
                        continue
                    hit_ab = limb_hits_box(pa["kpts"], pb["box"], pb["scale"], cfg.kp_conf)
                    hit_ba = limb_hits_box(pb["kpts"], pa["box"], pa["scale"], cfg.kp_conf)
                    max_spd = max(pa["spd"], pb["spd"])

                    cond_strike = (max_spd >= cfg.arm_speed_thr) and (hit_ab or hit_ba or iou >= 0.15)
                    cond_mutual = (
                        pa["spd"] >= 0.7 * cfg.arm_speed_thr
                        and pb["spd"] >= 0.7 * cfg.arm_speed_thr
                        and iou >= 0.08
                    )
                    cond_fall = (pa["fall"] or pb["fall"]) and (dist_n <= 1.2 or iou >= 0.05)

                    if cond_strike or cond_mutual or cond_fall:
                        sus_pairs.append((pa, pb))
                        involved.update((pa["id"], pb["id"]))
                        frame_peak_spd = max(frame_peak_spd, max_spd)
                        frame_max_iou = max(frame_max_iou, iou)
                        if cond_fall and not (cond_strike or cond_mutual):
                            frame_has_fall = True

            hit_win.append(1 if sus_pairs else 0)
            alert_on = sum(hit_win) >= min_hits

            for p in persons:
                is_hot = p["id"] in involved
                col = (0, 0, 255) if (alert_on and is_hot) else ((0, 165, 255) if is_hot else (0, 200, 0))
                x1, y1, x2, y2 = p["box"].astype(int)
                cv2.rectangle(out, (x1, y1), (x2, y2), col, 2)
                cv2.putText(
                    out, f"ID:{p['id']} v={p['spd']:.1f}", (x1, max(18, y1 - 6)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.52, col, 2, cv2.LINE_AA,
                )
                kp = p["kpts"]
                for a, b in SKELETON:
                    if kp[a, 2] >= cfg.kp_conf and kp[b, 2] >= cfg.kp_conf:
                        cv2.line(out, (int(kp[a, 0]), int(kp[a, 1])), (int(kp[b, 0]), int(kp[b, 1])), col, 1)

            for pa, pb in sus_pairs:
                cv2.line(out, (int(pa["cx"]), int(pa["cy"])), (int(pb["cx"]), int(pb["cy"])), (0, 0, 255), 3)

            banner = f"CLASSO AI | {cfg.zone_type} | t={cur_sec:.1f}s | hits={sum(hit_win)}/{hit_win.maxlen} | people={len(persons)}"
            if alert_on:
                banner = f"CANH BAO: NGHI NGO XO XAT | {banner}"
                cv2.rectangle(out, (0, 0), (w, 44), (0, 0, 210), -1)
                cv2.putText(out, banner, (12, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (255, 255, 255), 2, cv2.LINE_AA)
            else:
                cv2.rectangle(out, (0, 0), (min(w, 720), 34), (20, 20, 20), -1)
                cv2.putText(out, banner, (12, 23), cv2.FONT_HERSHEY_SIMPLEX, 0.52, (255, 255, 255), 1, cv2.LINE_AA)

            writer.write(out)

            snap = resize_max_w(out, 960)
            if alert_on:
                ev_last_alert = cur_sec
                if frame_peak_spd >= ev_peak_spd or ev_peak_frame is None:
                    ev_peak_frame = snap.copy()
                ev_peak_spd = max(ev_peak_spd, frame_peak_spd)
                ev_max_iou = max(ev_max_iou, frame_max_iou)
                ev_ids.update(involved)
                if frame_has_fall:
                    ev_type = "FALL_DETECTED"
                if not ev_active and (cur_sec - last_ev_end) >= cfg.cooldown_sec:
                    ev_active = True
                    ev_start_sec = max(0.0, cur_sec - cfg.pre_event_sec)
                    ev_frames = list(pre_buf)
            if ev_active:
                ev_frames.append(snap)
                if (cur_sec - ev_last_alert) >= cfg.post_event_sec or len(ev_frames) >= max_clip_frames:
                    finalize_event(cur_sec)
            pre_buf.append(snap)

            done += 1
            if done % 200 == 0:
                stale = [k for k, t in last_seen.items() if cur_sec - t > 5.0]
                for k in stale:
                    last_seen.pop(k, None)
                    hist.pop(k, None)
            frame_idx += 1

        if ev_active:
            finalize_event(frame_idx / fps)
    finally:
        cap.release()
        writer.release()

    log_path = os.path.join(ev_dir, "events_log.json")
    with open(log_path, "w", encoding="utf-8") as f:
        json.dump(events, f, ensure_ascii=False, indent=2)

    return {
        "processed_frames": done,
        "elapsed_sec": round(time.time() - t0, 2),
        "annotated_video": annotated_out,
        "events_log": log_path,
        "events": events,
    }
