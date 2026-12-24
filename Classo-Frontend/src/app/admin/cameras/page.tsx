'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Cpu,
  Edit3,
  Eye,
  Grid2x2,
  Grid3x3,
  History,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Video,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { apiJson } from '@/lib/api';
import { connectRealtimeSocket } from '@/lib/realtime';
import { CameraStreamPlayer } from '@/components/cameras/CameraStreamPlayer';

interface CameraAiConfig {
  armSpeedThr: number;
  pairDistThr: number;
  pairIouThr: number;
  minHitSec: number;
  blurFaces: boolean;
  stage2Mode: 'GEMINI_VISION' | 'BIGRU_LOCAL' | 'DISABLED';
}

interface CameraItem {
  id: string;
  name: string;
  classId: string | null;
  className: string | null;
  gradeLevel: number | null;
  roomNumber: string | null;
  homeroomTeacherName: string | null;
  zoneType: 'CLASSROOM' | 'GATE' | 'CANTEEN' | 'PLAYGROUND' | 'HALLWAY';
  location: string | null;
  streamProtocol: 'DEMO_LIVE' | 'HLS' | 'WEBRTC' | 'RTSP_PROXY';
  streamUrl: string;
  status: 'ONLINE' | 'OFFLINE' | 'MAINTENANCE';
  resolution: string;
  isAudioEnabled: boolean;
  parentViewEnabled: boolean;
  aiEnabled: boolean;
  aiConfig: CameraAiConfig | null;
  newAlertCount: number;
  lastHeartbeatAt: string | null;
}

interface CameraAlertItem {
  id: string;
  cameraId: string;
  eventType: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  stage1Score: number | null;
  peakArmSpeed: number | null;
  maxPairIou: number | null;
  trackIds: number[] | null;
  stage2Verified: boolean;
  stage2Category: string | null;
  stage2Reason: string | null;
  clipUrl: string | null;
  thumbnailUrl: string | null;
  status: 'NEW' | 'CONFIRMED' | 'FALSE_ALARM' | 'RESOLVED';
  reviewNote: string | null;
  occurredAt: string;
  camera: { id: string; name: string; zoneType: string; location: string | null };
  class?: { id: string; name: string } | null;
  reviewer?: { id: string; fullName: string } | null;
}

interface ClassOption {
  id: string;
  name: string;
  gradeLevel: number;
  roomNumber?: string | null;
}

interface AuditLogItem {
  id: string;
  action: string;
  entityName: string;
  newValue: any;
  createdAt: string;
  actor?: { fullName: string; phone: string } | null;
}

const ZONE_LABELS: Record<string, string> = {
  CLASSROOM: 'Lớp học',
  GATE: 'Cổng trường',
  CANTEEN: 'Bếp bán trú',
  PLAYGROUND: 'Sân chơi',
  HALLWAY: 'Hành lang',
};

const SEVERITY_META: Record<string, { label: string; cls: string }> = {
  HIGH: { label: 'Khẩn cấp', cls: 'bg-rose-100 text-rose-700 border-rose-200' },
  MEDIUM: { label: 'Cần kiểm tra', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  LOW: { label: 'Mức thấp', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

const ALERT_STATUS_META: Record<string, { label: string; cls: string }> = {
  NEW: { label: 'Mới phát hiện', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  CONFIRMED: { label: 'Đã xác nhận sự cố', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  FALSE_ALARM: { label: 'Báo nhầm (Hard Negative)', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  RESOLVED: { label: 'Đã xử lý xong', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export default function AdminCamerasPage() {
  const [activeTab, setActiveTab] = useState<'wall' | 'manage' | 'alerts'>('wall');
  const [gridCols, setGridCols] = useState<2 | 3>(3);
  const [cameras, setCameras] = useState<CameraItem[]>([]);
  const [kpis, setKpis] = useState({ total: 0, online: 0, offline: 0, parentEnabled: 0, aiEnabled: 0 });
  const [alerts, setAlerts] = useState<CameraAlertItem[]>([]);
  const [newAlertCount, setNewAlertCount] = useState(0);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState<string>('ALL');
  const [gradeFilter, setGradeFilter] = useState<string>('ALL');
  const [alertStatusFilter, setAlertStatusFilter] = useState<string>('ALL');

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CameraItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [formName, setFormName] = useState('');
  const [formClassId, setFormClassId] = useState('');
  const [formZone, setFormZone] = useState<CameraItem['zoneType']>('CLASSROOM');
  const [formLocation, setFormLocation] = useState('');
  const [formProtocol, setFormProtocol] = useState<CameraItem['streamProtocol']>('DEMO_LIVE');
  const [formUrl, setFormUrl] = useState('demo://kimdong/camera-new');
  const [formStatus, setFormStatus] = useState<CameraItem['status']>('ONLINE');
  const [formParentView, setFormParentView] = useState(false);
  const [formAiEnabled, setFormAiEnabled] = useState(true);
  const [formArmSpeed, setFormArmSpeed] = useState(2.4);
  const [formPairDist, setFormPairDist] = useState(0.85);
  const [formMinHitSec, setFormMinHitSec] = useState(0.45);
  const [formBlurFaces, setFormBlurFaces] = useState(true);

  // Audit Drawer
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [previewEvidence, setPreviewEvidence] = useState<{
    title: string;
    thumbnailUrl?: string | null;
    clipUrl?: string | null;
  } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [camRes, alertRes, classList] = await Promise.all([
        apiJson<{ items: CameraItem[]; kpis: typeof kpis }>('/cameras'),
        apiJson<{ items: CameraAlertItem[]; newCount: number }>('/cameras/alerts?limit=40'),
        apiJson<ClassOption[]>('/classes'),
      ]);
      setCameras(camRes?.items ?? []);
      if (camRes?.kpis) setKpis(camRes.kpis);
      setAlerts(alertRes?.items ?? []);
      setNewAlertCount(alertRes?.newCount ?? 0);
      setClasses(classList ?? []);
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Lắng nghe cảnh báo AI 2 tầng Realtime qua Socket.io
  useEffect(() => {
    const socket = connectRealtimeSocket();
    if (!socket) return;
    const onCameraAlert = (payload: any) => {
      setBanner({
        type: 'err',
        text: `🚨 CẢNH BÁO AI REALTIME tại ${payload?.cameraName ?? 'Camera'}: ${
          payload?.stage2Reason || payload?.eventType
        }`,
      });
      void loadAll();
    };
    socket.on('camera:alert', onCameraAlert);
    return () => {
      socket.off('camera:alert', onCameraAlert);
    };
  }, [loadAll]);

  const filteredCameras = useMemo(() => {
    return cameras.filter((c) => {
      if (zoneFilter !== 'ALL' && c.zoneType !== zoneFilter) return false;
      if (gradeFilter !== 'ALL' && String(c.gradeLevel ?? '') !== gradeFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          (c.location ?? '').toLowerCase().includes(q) ||
          (c.className ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [cameras, zoneFilter, gradeFilter, search]);

  const filteredAlerts = useMemo(() => {
    if (alertStatusFilter === 'ALL') return alerts;
    return alerts.filter((a) => a.status === alertStatusFilter);
  }, [alerts, alertStatusFilter]);

  const handleSeedDefaults = async () => {
    setSeeding(true);
    setBanner(null);
    try {
      const res = await apiJson<{ seededCameras: number; seededAlerts: number }>(
        '/cameras/seed-defaults',
        { method: 'POST' },
      );
      setBanner({
        type: 'ok',
        text: `Đã khởi tạo ${res.seededCameras} Camera chuẩn Trường Tiểu học Kim Đồng & ${res.seededAlerts} sự kiện AI mẫu.`,
      });
      await loadAll();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setSeeding(false);
    }
  };

  const handleSimulateAiAlert = async () => {
    const target = cameras.find((c) => c.zoneType === 'PLAYGROUND') ?? cameras[0];
    if (!target) {
      setBanner({ type: 'err', text: 'Chưa có camera nào để giả lập sự kiện AI.' });
      return;
    }
    setSimulating(true);
    try {
      await apiJson('/cameras/ai-events/simulate', {
        method: 'POST',
        body: JSON.stringify({
          cameraId: target.id,
          eventType: 'FIGHT_SUSPECTED',
          severity: 'HIGH',
          stage1Score: 0.92,
          peakArmSpeed: 3.65,
          maxPairIou: 0.27,
          trackIds: [12, 19],
          stage2Verified: true,
          stage2Category: 'PUSHING',
          stage2Reason:
            'Tầng 1 (YOLO11-pose v=3.65 scales/s, IoU=0.27) + Tầng 2 (Gemini Vision đã làm mờ mặt NĐ 13): Phát hiện xô đẩy mạnh giữa 2 học sinh, cần kiểm tra ngay.',
          clipUrl: '/videos/clips/playground_fight_clip.mp4',
          thumbnailUrl: '/videos/snapshots/playground_fight_peak.jpg',
        }),
      });
      setActiveTab('alerts');
      await loadAll();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setSimulating(false);
    }
  };

  const handleToggleParentView = async (cam: CameraItem) => {
    try {
      await apiJson(`/cameras/${cam.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ parentViewEnabled: !cam.parentViewEnabled }),
      });
      setBanner({
        type: 'ok',
        text: `${!cam.parentViewEnabled ? 'Đã BẬT' : 'Đã TẮT'} quyền xem camera cho Phụ huynh tại ${cam.name} (đã ghi Audit Log).`,
      });
      await loadAll();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  const handlePing = async (cam: CameraItem) => {
    try {
      const res = await apiJson<{ latencyMs: number | null; status: string }>(
        `/cameras/${cam.id}/ping`,
        { method: 'POST' },
      );
      setBanner({
        type: 'ok',
        text: `Ping ${cam.name}: ${res.status}${res.latencyMs ? ` (${res.latencyMs}ms)` : ''}.`,
      });
      await loadAll();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  const handleDeleteCamera = async (cam: CameraItem) => {
    if (!confirm(`Xác nhận xóa "${cam.name}" khỏi hệ thống?`)) return;
    try {
      await apiJson(`/cameras/${cam.id}`, { method: 'DELETE' });
      setBanner({ type: 'ok', text: `Đã xóa ${cam.name}.` });
      await loadAll();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  const handleReviewAlert = async (
    alertId: string,
    status: 'CONFIRMED' | 'FALSE_ALARM' | 'RESOLVED',
    note: string,
  ) => {
    try {
      await apiJson(`/cameras/alerts/${alertId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reviewNote: note }),
      });
      setBanner({
        type: 'ok',
        text:
          status === 'FALSE_ALARM'
            ? 'Đã đánh dấu Báo nhầm & lưu làm mẫu Hard Negative để tối ưu AI.'
            : status === 'CONFIRMED'
              ? 'Đã xác nhận sự cố & ghi nhật ký kiểm toán.'
              : 'Đã đánh dấu xử lý xong sự cố.',
      });
      await loadAll();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  const openCreateModal = () => {
    setEditing(null);
    setFormName('');
    setFormClassId('');
    setFormZone('CLASSROOM');
    setFormLocation('');
    setFormProtocol('DEMO_LIVE');
    setFormUrl('demo://kimdong/camera-new');
    setFormStatus('ONLINE');
    setFormParentView(false);
    setFormAiEnabled(true);
    setFormArmSpeed(2.4);
    setFormPairDist(0.85);
    setFormMinHitSec(0.45);
    setFormBlurFaces(true);
    setModalOpen(true);
  };

  const openEditModal = (cam: CameraItem) => {
    setEditing(cam);
    setFormName(cam.name);
    setFormClassId(cam.classId ?? '');
    setFormZone(cam.zoneType);
    setFormLocation(cam.location ?? '');
    setFormProtocol(cam.streamProtocol);
    setFormUrl(cam.streamUrl);
    setFormStatus(cam.status);
    setFormParentView(cam.parentViewEnabled);
    setFormAiEnabled(cam.aiEnabled);
    setFormArmSpeed(cam.aiConfig?.armSpeedThr ?? 2.4);
    setFormPairDist(cam.aiConfig?.pairDistThr ?? 0.85);
    setFormMinHitSec(cam.aiConfig?.minHitSec ?? 0.45);
    setFormBlurFaces(cam.aiConfig?.blurFaces ?? true);
    setModalOpen(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formUrl.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: formName.trim(),
        classId: formZone === 'CLASSROOM' ? formClassId || null : null,
        zoneType: formZone,
        location: formLocation.trim() || undefined,
        streamProtocol: formProtocol,
        streamUrl: formUrl.trim(),
        status: formStatus,
        parentViewEnabled: formParentView,
        aiEnabled: formAiEnabled,
        aiConfig: {
          armSpeedThr: Number(formArmSpeed),
          pairDistThr: Number(formPairDist),
          minHitSec: Number(formMinHitSec),
          blurFaces: formBlurFaces,
          stage2Mode: 'GEMINI_VISION' as const,
        },
      };
      if (editing) {
        await apiJson(`/cameras/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setBanner({ type: 'ok', text: `Đã cập nhật cấu hình ${formName}.` });
      } else {
        await apiJson('/cameras', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setBanner({ type: 'ok', text: `Đã thêm mới ${formName}.` });
      }
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const openAuditDrawer = async () => {
    setAuditOpen(true);
    try {
      const logs = await apiJson<AuditLogItem[]>('/cameras/audit-logs?limit=25');
      setAuditLogs(logs ?? []);
    } catch {
      setAuditLogs([]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Video className="w-5 h-5 text-blue-600" />
            Trung tâm Camera Lớp học & AI An toàn Học đường (2 Tầng)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Giám sát trực tiếp 6 lớp (1A1–5A2) & khu vực chung · Tự động làm mờ mặt trẻ em NĐ 13/2023 · Tầng 1 YOLO11-pose + Tầng 2 Gemini Vision
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {cameras.length === 0 && (
            <button
              type="button"
              onClick={handleSeedDefaults}
              disabled={seeding}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50"
            >
              {seeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Khởi tạo 9 Camera chuẩn Kim Đồng
            </button>
          )}
          <button
            type="button"
            onClick={handleSimulateAiAlert}
            disabled={simulating || cameras.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold shadow-xs disabled:opacity-50"
          >
            {simulating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
            Giả lập Cảnh báo AI Realtime
          </button>
          <button
            type="button"
            onClick={openAuditDrawer}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
          >
            <History className="w-3.5 h-3.5" />
            Audit Log Camera
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm Camera
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
            banner.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} className="p-0.5 hover:opacity-70">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500">Tổng Camera hoạt động</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{kpis.online}</span>
            <span className="text-xs text-slate-500">/ {kpis.total} thiết bị</span>
          </div>
          <div className="mt-1 text-[11px] text-emerald-600 font-medium">
            {kpis.aiEnabled} camera đang bật AI YOLO11-pose
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500">Lớp mở quyền Phụ huynh</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-blue-600">{kpis.parentEnabled}</span>
            <span className="text-xs text-slate-500">lớp học</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Tự ẩn giờ ngủ trưa (11:00–14:00) · NĐ 13/2023
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500">Cảnh báo AI chưa xử lý</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className={`text-2xl font-bold ${newAlertCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {newAlertCount}
            </span>
            <span className="text-xs text-slate-500">sự cố mới</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Tổng {alerts.length} sự kiện ghi nhận từ 2 tầng AI
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500">Bảo mật hình ảnh trẻ em</div>
          <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-emerald-700">
            <ShieldCheck className="w-4 h-4" />
            Face Blur 0ms + Watermark
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Che 5 khớp mặt YOLO trước khi gửi VLM Tầng 2
          </div>
        </div>
      </div>

      {/* Tabs + Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('wall')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
              activeTab === 'wall' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            Live Wall Giám sát ({filteredCameras.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('manage')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
              activeTab === 'manage' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            Cấu hình AI & Quyền Phụ huynh
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('alerts')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
              activeTab === 'alerts' ? 'bg-rose-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BellRing className="w-3.5 h-3.5" />
            Hộp thư Cảnh báo AI 2 tầng
            {newAlertCount > 0 && (
              <span className="inline-flex items-center whitespace-nowrap px-1.5 py-0.2 rounded-full bg-white text-rose-600 text-[10px] font-extrabold">
                {newAlertCount}
              </span>
            )}
          </button>
        </div>

        {activeTab !== 'alerts' ? (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm lớp, vị trí..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs w-44"
              />
            </div>
            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="ALL">Tất cả khu vực</option>
              <option value="CLASSROOM">Lớp học</option>
              <option value="GATE">Cổng trường</option>
              <option value="CANTEEN">Bếp bán trú</option>
              <option value="PLAYGROUND">Sân chơi</option>
              <option value="HALLWAY">Hành lang</option>
            </select>
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="ALL">Tất cả Khối</option>
              {[1, 2, 3, 4, 5].map((g) => (
                <option key={g} value={String(g)}>
                  Khối {g}
                </option>
              ))}
            </select>
            {activeTab === 'wall' && (
              <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setGridCols(2)}
                  className={`p-1.5 ${gridCols === 2 ? 'bg-blue-50 text-blue-600' : 'text-slate-500'}`}
                  title="Lưới 2x2"
                >
                  <Grid2x2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setGridCols(3)}
                  className={`p-1.5 ${gridCols === 3 ? 'bg-blue-50 text-blue-600' : 'text-slate-500'}`}
                  title="Lưới 3x3"
                >
                  <Grid3x3 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <select
            value={alertStatusFilter}
            onChange={(e) => setAlertStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="NEW">Mới phát hiện</option>
            <option value="CONFIRMED">Đã xác nhận sự cố</option>
            <option value="FALSE_ALARM">Báo nhầm (Hard Negative)</option>
            <option value="RESOLVED">Đã xử lý xong</option>
          </select>
        )}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          Đang tải hệ thống Camera & Cảnh báo AI...
        </div>
      ) : activeTab === 'wall' ? (
        filteredCameras.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
            <Video className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="text-sm font-semibold text-slate-700">Chưa có camera nào khớp bộ lọc</div>
            <button
              type="button"
              onClick={handleSeedDefaults}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
            >
              Khởi tạo ngay 9 Camera Trường Tiểu học Kim Đồng
            </button>
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 ${
              gridCols === 2 ? 'lg:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3'
            } gap-4`}
          >
            {filteredCameras.map((cam) => (
              <div
                key={cam.id}
                className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2.5 shadow-2xs"
              >
                <CameraStreamPlayer
                  name={cam.name}
                  location={cam.location}
                  zoneType={cam.zoneType}
                  status={cam.status}
                  resolution={cam.resolution}
                  streamProtocol={cam.streamProtocol}
                  streamUrl={cam.streamUrl}
                  aiEnabled={cam.aiEnabled}
                  blurFaces={cam.aiConfig?.blurFaces ?? true}
                  hasActiveAlert={cam.newAlertCount > 0}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                    {cam.className && (
                      <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">
                        Lớp {cam.className}
                      </span>
                    )}
                    {cam.homeroomTeacherName && (
                      <span className="truncate max-w-[140px]">GVCN: {cam.homeroomTeacherName}</span>
                    )}
                    {cam.aiEnabled && (
                      <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
                        v≥{cam.aiConfig?.armSpeedThr ?? 2.4}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {cam.zoneType === 'CLASSROOM' && (
                      <button
                        type="button"
                        onClick={() => handleToggleParentView(cam)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border transition ${
                          cam.parentViewEnabled
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                        }`}
                        title="Bật/tắt quyền xem cho Phụ huynh lớp này"
                      >
                        <Eye className="w-3 h-3" />
                        {cam.parentViewEnabled ? 'PH: Mở' : 'PH: Tắt'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(cam)}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      title="Cấu hình Camera & Ngưỡng AI"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : activeTab === 'manage' ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="px-4 py-3">Camera / Vị trí</th>
                <th className="px-4 py-3">Khu vực / Lớp</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Cấu hình AI Tầng 1</th>
                <th className="px-4 py-3">Quyền Phụ huynh (NĐ 13)</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredCameras.map((cam) => (
                <tr key={cam.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{cam.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {cam.location || cam.streamUrl} · {cam.streamProtocol} ({cam.resolution})
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                      {ZONE_LABELS[cam.zoneType] ?? cam.zoneType}
                    </span>
                    {cam.className && (
                      <span className="inline-flex items-center whitespace-nowrap ml-1.5 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">
                        {cam.className}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`whitespace-nowrap inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold ${
                        cam.status === 'ONLINE'
                          ? 'bg-emerald-50 text-emerald-700'
                          : cam.status === 'MAINTENANCE'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      {cam.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {cam.aiEnabled ? (
                      <div className="space-y-0.5 text-[11px]">
                        <div className="font-semibold text-indigo-700">
                          v≥{cam.aiConfig?.armSpeedThr ?? 2.4} · dist≤{cam.aiConfig?.pairDistThr ?? 0.85} · hit≥
                          {cam.aiConfig?.minHitSec ?? 0.45}s
                        </div>
                        <div className="text-slate-500">
                          {cam.aiConfig?.blurFaces !== false ? '✅ Blur mặt 5 khớp YOLO' : '⚠️ Không blur'} · Tầng 2: Gemini Vision
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-400">Đang tắt AI</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {cam.zoneType === 'CLASSROOM' ? (
                      <button
                        type="button"
                        onClick={() => handleToggleParentView(cam)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                          cam.parentViewEnabled
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {cam.parentViewEnabled ? 'Đang mở (07:30–11:00, 14:00–16:15)' : 'Đang tắt'}
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">Chỉ nội bộ BGH</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handlePing(cam)}
                        className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600"
                        title="Ping kiểm tra tín hiệu"
                      >
                        <Activity className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(cam)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                        title="Chỉnh sửa"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCamera(cam)}
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-500"
                        title="Xóa camera"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* TAB 3: Hộp thư Cảnh báo AI 2 tầng */
        <div className="space-y-3">
          {filteredAlerts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              Không có cảnh báo AI nào trong trạng thái này.
            </div>
          ) : (
            filteredAlerts.map((al) => {
              const sev = SEVERITY_META[al.severity] ?? SEVERITY_META.MEDIUM;
              const st = ALERT_STATUS_META[al.status] ?? ALERT_STATUS_META.NEW;
              return (
                <div
                  key={al.id}
                  className={`bg-white rounded-2xl border p-4 space-y-3 ${
                    al.status === 'NEW' ? 'border-rose-200 shadow-sm' : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          al.severity === 'HIGH'
                            ? 'bg-rose-100 text-rose-600'
                            : al.severity === 'MEDIUM'
                              ? 'bg-amber-100 text-amber-600'
                              : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {al.severity === 'HIGH' ? (
                          <ShieldAlert className="w-5 h-5" />
                        ) : (
                          <AlertTriangle className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">{al.camera.name}</span>
                          <span className={`inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${sev.cls}`}>
                            {sev.label}
                          </span>
                          <span className={`inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full text-[10.5px] font-semibold border ${st.cls}`}>
                            {st.label}
                          </span>
                          {al.stage2Verified && (
                            <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              ✓ Tầng 2 đã xác minh ({al.stage2Category ?? 'AI'})
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          Thời điểm: {new Date(al.occurredAt).toLocaleString('vi-VN')} · Sự kiện:{' '}
                          <b>{al.eventType}</b>
                          {al.peakArmSpeed ? ` · Vận tốc tay đỉnh: ${al.peakArmSpeed} scales/s` : ''}
                          {al.maxPairIou ? ` · IoU cặp: ${al.maxPairIou}` : ''}
                          {Array.isArray(al.trackIds) && al.trackIds.length > 0
                            ? ` · Track IDs: [${al.trackIds.join(', ')}]`
                            : ''}
                        </div>
                      </div>
                    </div>

                    {al.status === 'NEW' || al.status === 'CONFIRMED' ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {al.status === 'NEW' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleReviewAlert(
                                al.id,
                                'CONFIRMED',
                                'BGH đã xác nhận sự cố và liên hệ GVCN xử lý.',
                              )
                            }
                            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Xác nhận sự cố
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleReviewAlert(
                              al.id,
                              'RESOLVED',
                              'Đã trao đổi với học sinh và GVCN, tình hình ổn định.',
                            )
                          }
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Đã xử lý xong
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleReviewAlert(
                              al.id,
                              'FALSE_ALARM',
                              'Học sinh đùa giỡn bình thường — lưu Hard Negative.',
                            )
                          }
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Báo nhầm
                        </button>
                      </div>
                    ) : null}
                  </div>

                  {al.stage2Reason && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-700">
                      <span className="font-bold text-indigo-700">Phân tích AI Tầng 2: </span>
                      {al.stage2Reason}
                    </div>
                  )}

                  {/* Ảnh chụp khoảnh khắc đánh nhau / té ngã (có khung xương YOLO11-pose) & Clip bằng chứng */}
                  {(al.thumbnailUrl?.startsWith('/videos/') || al.clipUrl?.startsWith('/videos/')) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      {al.thumbnailUrl?.startsWith('/videos/') && (
                        <div className="rounded-xl border border-rose-200 bg-slate-950 overflow-hidden">
                          <div className="px-3 py-1.5 bg-rose-600 text-white text-[11px] font-bold flex items-center justify-between">
                            <span>📸 Ảnh chụp tự động khoảnh khắc đỉnh điểm (YOLO11-pose)</span>
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewEvidence({
                                  title: `${al.camera.name} — Khoảnh khắc phát hiện`,
                                  thumbnailUrl: al.thumbnailUrl,
                                  clipUrl: al.clipUrl,
                                })
                              }
                              className="underline hover:text-amber-200"
                            >
                              Phóng to
                            </button>
                          </div>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={al.thumbnailUrl}
                            alt="Khoảnh khắc phát hiện xô xát"
                            onClick={() =>
                              setPreviewEvidence({
                                title: `${al.camera.name} — Khoảnh khắc phát hiện`,
                                thumbnailUrl: al.thumbnailUrl,
                                clipUrl: al.clipUrl,
                              })
                            }
                            className="w-full h-48 object-cover cursor-pointer hover:opacity-95 transition"
                          />
                        </div>
                      )}
                      {al.clipUrl?.startsWith('/videos/') && (
                        <div className="rounded-xl border border-slate-200 bg-slate-950 overflow-hidden">
                          <div className="px-3 py-1.5 bg-slate-800 text-slate-200 text-[11px] font-bold">
                            🎬 Clip bằng chứng cắt tự động (1.5s trước → 1.5s sau)
                          </div>
                          <video
                            src={al.clipUrl}
                            controls
                            muted
                            playsInline
                            className="w-full h-48 object-cover"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {al.reviewNote && (
                    <div className="text-[11.5px] text-slate-500">
                      <b>Ghi chú BGH{al.reviewer ? ` (${al.reviewer.fullName})` : ''}:</b> {al.reviewNote}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Modal Thêm / Sửa Camera */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">
                {editing ? 'Cấu hình Camera & Ngưỡng AI' : 'Thêm mới Camera Lớp học / Khu vực'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveModal} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Tên Camera *</label>
                  <input
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="VD: Camera 10 — Hành lang Tầng 2 Nhà B"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Khu vực</label>
                  <select
                    value={formZone}
                    onChange={(e) => setFormZone(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="CLASSROOM">Lớp học</option>
                    <option value="GATE">Cổng trường</option>
                    <option value="CANTEEN">Bếp bán trú</option>
                    <option value="PLAYGROUND">Sân chơi</option>
                    <option value="HALLWAY">Hành lang</option>
                  </select>
                </div>
                {formZone === 'CLASSROOM' ? (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Gắn với Lớp học</label>
                    <select
                      value={formClassId}
                      onChange={(e) => setFormClassId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">-- Chọn lớp --</option>
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          Lớp {c.name} (Khối {c.gradeLevel})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Trạng thái</label>
                    <select
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="ONLINE">ONLINE</option>
                      <option value="MAINTENANCE">MAINTENANCE</option>
                      <option value="OFFLINE">OFFLINE</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Giao thức phát</label>
                  <select
                    value={formProtocol}
                    onChange={(e) => setFormProtocol(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="DEMO_LIVE">DEMO_LIVE (Mô phỏng phòng học)</option>
                    <option value="HLS">HLS (.m3u8 từ NVR / MediaMTX)</option>
                    <option value="RTSP_PROXY">RTSP_PROXY (IP Camera nội bộ)</option>
                    <option value="WEBRTC">WEBRTC</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vị trí lắp đặt</label>
                  <input
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder="Góc bảng trước lớp · Tầng 2"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Stream URL *</label>
                  <input
                    required
                    value={formUrl}
                    onChange={(e) => setFormUrl(e.target.value)}
                    placeholder="https://stream.school.edu.vn/hls/5a1.m3u8 hoặc demo://kimdong/5a1"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-[11px]"
                  />
                </div>
              </div>

              {/* Cấu hình AI Tầng 1 */}
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-900">Cấu hình AI Phát hiện Xô xát & Té ngã (YOLO11-pose)</span>
                  <label className="inline-flex items-center gap-1.5 font-semibold text-indigo-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formAiEnabled}
                      onChange={(e) => setFormAiEnabled(e.target.checked)}
                    />
                    Bật AI
                  </label>
                </div>
                {formAiEnabled && (
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        ARM_SPEED_THR (scales/s)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={formArmSpeed}
                        onChange={(e) => setFormArmSpeed(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        PAIR_DIST_THR
                      </label>
                      <input
                        type="number"
                        step="0.05"
                        value={formPairDist}
                        onChange={(e) => setFormPairDist(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        MIN_HIT_SEC (giây)
                      </label>
                      <input
                        type="number"
                        step="0.05"
                        value={formMinHitSec}
                        onChange={(e) => setFormMinHitSec(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                      />
                    </div>
                    <label className="col-span-3 inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formBlurFaces}
                        onChange={(e) => setFormBlurFaces(e.target.checked)}
                      />
                      Tự động làm mờ khuôn mặt bằng 5 khớp đầu YOLO (Nghị định 13/2023/NĐ-CP)
                    </label>
                  </div>
                )}
              </div>

              {formZone === 'CLASSROOM' && (
                <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formParentView}
                    onChange={(e) => setFormParentView(e.target.checked)}
                  />
                  <span>
                    <b>Mở quyền xem Camera cho Phụ huynh lớp này</b> (chỉ mở Thứ 2–Thứ 6, 07:30–11:00 & 14:00–16:15, tự ẩn giờ ngủ trưa).
                  </span>
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editing ? 'Lưu thay đổi' : 'Tạo Camera'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Phóng to Ảnh chụp khoảnh khắc sự cố AI */}
      {previewEvidence && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewEvidence(null)}
        >
          <div
            className="bg-slate-900 rounded-2xl border border-slate-700 shadow-2xl w-full max-w-4xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between text-white">
              <div className="text-sm font-bold">{previewEvidence.title}</div>
              <button
                type="button"
                onClick={() => setPreviewEvidence(null)}
                className="p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {previewEvidence.thumbnailUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewEvidence.thumbnailUrl}
                alt={previewEvidence.title}
                className="w-full max-h-[75vh] object-contain bg-black"
              />
            )}
          </div>
        </div>
      )}

      {/* Modal Audit Log Camera */}
      {auditOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <History className="w-4 h-4 text-blue-600" />
                Nhật ký Kiểm toán Camera & Cảnh báo AI (Nghị định 13/2023)
              </h3>
              <button type="button" onClick={() => setAuditOpen(false)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="divide-y divide-slate-100 max-h-[65vh] overflow-y-auto">
              {auditLogs.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">Chưa có bản ghi kiểm toán camera nào.</div>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="px-5 py-3 text-xs flex items-start justify-between gap-3">
                    <div>
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold text-[10.5px]">
                        {log.action}
                      </span>
                      <span className="ml-2 font-semibold text-slate-800">
                        {log.actor?.fullName || 'Hệ thống AI Vision'}
                      </span>
                      <div className="text-[11px] text-slate-500 mt-1">
                        {JSON.stringify(log.newValue ?? {})}
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-400 shrink-0">
                      {new Date(log.createdAt).toLocaleString('vi-VN')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
