# Classo-Vision — Dịch vụ AI Giám sát An toàn Học đường 2 Tầng

Dịch vụ Python độc lập kết nối với **Classo-Backend** (`POST /api/v1/cameras/ai-events`) cho Trường Tiểu học Kim Đồng.

## Kiến trúc 2 tầng (Tuân thủ Nghị định 13/2023/NĐ-CP)
1. **Tầng 1 (`detector_stage1.py`)**:
   - `YOLO11s-pose` + `BoT-SORT` (ổn định ID khi học sinh áp sát).
   - Chuẩn hóa **`torso_scale`** (`shoulder_width * 2.8`) chống phóng đại vận tốc tay khi học sinh ngồi bàn bị che nửa thân dưới.
   - Phát hiện té ngã (`cond_fall`) có kiểm tra vận tốc rơi đầu/vai (`vy_head`) chống nhầm cúi nhặt bút.
   - **Zero-cost Face Blur**: Tự động làm mờ khuôn mặt trẻ em bằng chính 5 khớp đầu (`kp[0..4]`) của YOLO11-pose trước khi lưu clip `1.5s pre/post`.
2. **Tầng 2 (`verifier_stage2.py`)**:
   - Ghép 6 frame đã làm mờ mặt thành **Contact Sheet 3×2** gửi **Gemini Vision API** trả JSON phân loại `FIGHT | PUSHING | FALL | PLAYFUL | NORMAL`.
   - Khi xác nhận sự cố thật, tự động bắn Webhook (`X-Vision-Secret`) về `Classo-Backend` để lưu PostgreSQL + AuditLog + phát **Socket.io realtime** tới `/admin/cameras`.

## Chạy nhanh Local (FastAPI)
```bash
cd Classo-Vision
pip install -r requirements.txt
uvicorn worker:app --host 0.0.0.0 --port 8100
```

## Chạy trên Google Colab (GPU T4)
Mở file `Classo_Vision_Colab.ipynb`, tải kèm `detector_stage1.py` và `verifier_stage2.py`, chạy lần lượt Ô 1 → Ô 2 → Ô 3.
