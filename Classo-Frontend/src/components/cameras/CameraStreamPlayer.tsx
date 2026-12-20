'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Maximize2,
  ShieldAlert,
  ShieldCheck,
  VideoOff,
  Wifi,
  WifiOff,
} from 'lucide-react';

export interface CameraPlayerProps {
  name: string;
  location?: string | null;
  zoneType: string;
  status: string;
  resolution?: string;
  streamProtocol: string;
  streamUrl: string;
  aiEnabled?: boolean;
  blurFaces?: boolean;
  watermarkText?: string;
  hasActiveAlert?: boolean;
  compact?: boolean;
}

const ZONE_LABELS: Record<string, string> = {
  CLASSROOM: 'Lớp học',
  GATE: 'Cổng trường',
  CANTEEN: 'Bếp bán trú',
  PLAYGROUND: 'Sân chơi',
  HALLWAY: 'Hành lang',
};

export function CameraStreamPlayer({
  name,
  location,
  zoneType,
  status,
  resolution = '1080p',
  streamProtocol,
  streamUrl,
  aiEnabled = true,
  blurFaces = true,
  watermarkText = 'Ban Giám Hiệu · NĐ13/2023',
  hasActiveAlert = false,
  compact = false,
}: CameraPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [clock, setClock] = useState('');
  const [snapshotNotice, setSnapshotNotice] = useState(false);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClock(
        now.toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }) +
          ' · ' +
          now.toLocaleDateString('vi-VN'),
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const isRealVideoUrl =
    streamUrl.startsWith('/videos/') ||
    (streamProtocol !== 'DEMO_LIVE' &&
      (streamUrl.startsWith('http://') || streamUrl.startsWith('https://')));

  const handleFullscreen = () => {
    if (containerRef.current && containerRef.current.requestFullscreen) {
      containerRef.current.requestFullscreen().catch(() => {});
    }
  };

  const handleSnapshot = () => {
    const vid = videoRef.current;
    if (vid && vid.videoWidth > 0 && vid.videoHeight > 0) {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = vid.videoWidth;
        canvas.height = vid.videoHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
          // Đóng dấu thời gian & Watermark Nghị định 13/2023 lên ảnh chụp bằng chứng
          ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.fillRect(0, canvas.height - 44, canvas.width, 44);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 16px sans-serif';
          ctx.fillText(`${name} · ${clock} · ${watermarkText}`, 16, canvas.height - 16);
          const link = document.createElement('a');
          link.download = `classo-snapshot-${Date.now()}.png`;
          link.href = canvas.toDataURL('image/png');
          link.click();
        }
      } catch {
        // ignore cross-origin canvas errors
      }
    }
    setSnapshotNotice(true);
    setTimeout(() => setSnapshotNotice(false), 1800);
  };

  const isOnline = status === 'ONLINE';

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${
        compact ? 'aspect-video' : 'aspect-video'
      } rounded-xl overflow-hidden bg-slate-950 select-none border ${
        hasActiveAlert ? 'border-rose-500 ring-2 ring-rose-500/40' : 'border-slate-800'
      }`}
    >
      {!isOnline ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 text-slate-400 gap-2 p-4 text-center">
          <VideoOff className="w-8 h-8 text-slate-500" />
          <div className="text-xs font-semibold text-slate-300">
            {status === 'MAINTENANCE' ? 'Camera đang bảo trì' : 'Mất tín hiệu kết nối'}
          </div>
          <div className="text-[11px] text-slate-500">{location || name}</div>
        </div>
      ) : isRealVideoUrl ? (
        <video
          ref={videoRef}
          src={streamUrl}
          autoPlay
          loop
          muted
          playsInline
          controls={false}
          className="w-full h-full object-cover"
        />
      ) : (
        /* Giao diện luồng Live mô phỏng phòng học + lưới AI Pose trực quan */
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950">
          {/* Lưới kỹ thuật camera */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(148,163,184,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.2) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />

          {/* Mô phỏng khung người & AI YOLO11-pose + Face Blur NĐ 13 */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex items-end gap-8 opacity-85">
              {/* Học sinh A */}
              <div className="relative flex flex-col items-center">
                <div
                  className={`w-16 h-24 rounded-md border-2 ${
                    hasActiveAlert ? 'border-rose-500 bg-rose-500/10' : 'border-emerald-400/80 bg-emerald-400/5'
                  } relative`}
                >
                  <span
                    className={`absolute -top-4 left-0 text-[9px] font-mono font-bold px-1 rounded ${
                      hasActiveAlert ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
                    }`}
                  >
                    ID:12 v={hasActiveAlert ? '3.4' : '0.4'}
                  </span>
                  {/* Đầu học sinh được làm mờ mặt (Blur NĐ13) */}
                  <div
                    className={`w-5 h-5 rounded-full mx-auto mt-2 ${
                      blurFaces
                        ? 'bg-sky-300/40 backdrop-blur-md border border-sky-200/50'
                        : 'bg-slate-300/60'
                    }`}
                  />
                  {/* Khớp xương vai & tay */}
                  <div className="w-8 h-0.5 bg-emerald-300/80 mx-auto mt-1.5" />
                  <div className="w-0.5 h-8 bg-emerald-300/80 mx-auto" />
                </div>
              </div>

              {/* Đường nối tương tác nếu có cảnh báo */}
              {hasActiveAlert && (
                <div className="w-10 h-1 bg-rose-500 rounded-full mb-12 animate-pulse" />
              )}

              {/* Học sinh B */}
              <div className="relative flex flex-col items-center">
                <div
                  className={`w-16 h-24 rounded-md border-2 ${
                    hasActiveAlert ? 'border-rose-500 bg-rose-500/10' : 'border-emerald-400/80 bg-emerald-400/5'
                  } relative`}
                >
                  <span
                    className={`absolute -top-4 left-0 text-[9px] font-mono font-bold px-1 rounded ${
                      hasActiveAlert ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
                    }`}
                  >
                    ID:19 v={hasActiveAlert ? '2.8' : '0.3'}
                  </span>
                  <div
                    className={`w-5 h-5 rounded-full mx-auto mt-2 ${
                      blurFaces
                        ? 'bg-sky-300/40 backdrop-blur-md border border-sky-200/50'
                        : 'bg-slate-300/60'
                    }`}
                  />
                  <div className="w-8 h-0.5 bg-emerald-300/80 mx-auto mt-1.5" />
                  <div className="w-0.5 h-8 bg-emerald-300/80 mx-auto" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top HUD */}
      <div className="absolute top-2 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
              isOnline ? 'bg-rose-600/90 text-white' : 'bg-slate-700 text-slate-300'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full bg-white ${isOnline ? 'animate-pulse' : ''}`} />
            {isOnline ? 'LIVE' : 'OFFLINE'}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-slate-950/75 text-slate-200 text-[10px] font-semibold">
            {ZONE_LABELS[zoneType] ?? zoneType} · {resolution}
          </span>
          {aiEnabled && isOnline && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-600/85 text-white text-[10px] font-semibold">
              <ShieldCheck className="w-2.5 h-2.5" />
              YOLO11-Pose{blurFaces ? ' · Blur mặt' : ''}
            </span>
          )}
        </div>
        <div className="px-2 py-0.5 rounded-md bg-slate-950/75 text-slate-200 font-mono text-[10px] hidden sm:block">
          {clock}
        </div>
      </div>

      {/* Banner cảnh báo xô xát nếu có sự cố mới */}
      {hasActiveAlert && isOnline && (
        <div className="absolute top-9 left-2.5 right-2.5 bg-rose-600/90 text-white px-2.5 py-1 rounded-lg text-[10.5px] font-bold flex items-center gap-1.5 shadow-md animate-pulse">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">CẢNH BÁO AI 2 TẦNG: Phát hiện bất thường cần kiểm tra!</span>
        </div>
      )}

      {/* Dynamic Watermark chống phát tán trái phép (Nghị định 13/2023/NĐ-CP) */}
      {isOnline && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="rotate-[-18deg] text-white/15 font-mono text-xs sm:text-sm font-bold tracking-widest uppercase text-center px-4">
            {watermarkText}
          </div>
        </div>
      )}

      {/* Bottom HUD & Controls */}
      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-transparent px-3 py-2 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-bold text-white truncate">{name}</div>
          <div className="text-[10px] text-slate-300 truncate flex items-center gap-1">
            {isOnline ? (
              <Wifi className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
            ) : (
              <WifiOff className="w-2.5 h-2.5 text-rose-400 shrink-0" />
            )}
            <span className="truncate">{location || streamUrl}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {snapshotNotice && (
            <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.5 rounded font-semibold">
              Đã lưu ảnh
            </span>
          )}
          {isOnline && (
            <>
              <button
                type="button"
                onClick={handleSnapshot}
                title="Chụp ảnh lưu sự cố"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleFullscreen}
                title="Phóng to toàn màn hình"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
