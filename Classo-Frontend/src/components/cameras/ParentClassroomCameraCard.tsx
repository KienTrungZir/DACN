'use client';

import React, { useEffect, useState } from 'react';
import { Lock, ShieldCheck, Video, Eye, EyeOff, Loader2 } from 'lucide-react';
import { apiJson } from '@/lib/api';
import { CameraStreamPlayer } from './CameraStreamPlayer';

interface ParentCameraItem {
  id: string;
  name: string;
  className: string | null;
  location: string | null;
  zoneType: string;
  status: string;
  resolution: string;
  streamProtocol: string;
  streamUrl: string;
  aiEnabled: boolean;
  canViewNow: boolean;
  parentBlockedReason: string | null;
}

export function ParentClassroomCameraCard({ activeClassName }: { activeClassName?: string }) {
  const [cameras, setCameras] = useState<ParentCameraItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSession, setActiveSession] = useState<{
    cameraId: string;
    watermarkText: string;
  } | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    apiJson<{ items: ParentCameraItem[] }>('/cameras')
      .then((res) => {
        if (mounted) setCameras(res?.items ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const visibleCameras = activeClassName
    ? cameras.filter((c) => !c.className || c.className === activeClassName)
    : cameras;

  const handleOpenStream = async (camId: string) => {
    if (activeSession?.cameraId === camId) {
      setActiveSession(null);
      return;
    }
    setOpeningId(camId);
    setErrorMsg(null);
    try {
      const session = await apiJson<{ cameraId: string; watermarkText: string }>(
        `/cameras/${camId}/access-session`,
        { method: 'POST' },
      );
      setActiveSession({ cameraId: session.cameraId, watermarkText: session.watermarkText });
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setOpeningId(null);
    }
  };

  if (loading || visibleCameras.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Video className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Camera Lớp học của con</h2>
            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              Mở theo giờ học (07:30–11:00 & 14:00–16:15) · Tự ẩn giờ ngủ trưa NĐ 13/2023
            </p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
          {errorMsg}
        </div>
      )}

      <div className="space-y-3">
        {visibleCameras.map((cam) => {
          const isOpen = activeSession?.cameraId === cam.id;
          return (
            <div key={cam.id} className="rounded-xl border border-slate-200/80 p-3.5 space-y-3 bg-slate-50/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">{cam.name}</div>
                  <div className="text-[11px] text-slate-500">{cam.location || 'Phòng học chính khóa'}</div>
                </div>
                {cam.canViewNow ? (
                  <button
                    type="button"
                    disabled={openingId === cam.id}
                    onClick={() => handleOpenStream(cam.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      isOpen
                        ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {openingId === cam.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isOpen ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                    {isOpen ? 'Tắt luồng xem' : 'Xem trực tiếp'}
                  </button>
                ) : (
                  <span className="whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium border border-slate-200">
                    <Lock className="w-3 h-3" />
                    Tạm khóa theo khung giờ
                  </span>
                )}
              </div>

              {!cam.canViewNow && cam.parentBlockedReason && (
                <div className="text-[11px] text-slate-500 bg-white rounded-lg px-3 py-2 border border-slate-200/70">
                  {cam.parentBlockedReason}
                </div>
              )}

              {isOpen && (
                <CameraStreamPlayer
                  name={cam.name}
                  location={cam.location}
                  zoneType={cam.zoneType}
                  status={cam.status}
                  resolution={cam.resolution}
                  streamProtocol={cam.streamProtocol}
                  streamUrl={cam.streamUrl}
                  aiEnabled={cam.aiEnabled}
                  blurFaces={true}
                  watermarkText={activeSession?.watermarkText}
                  compact
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
