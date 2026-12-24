'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  GraduationCap,
  Loader2,
  Lock,
  MessageSquare,
  Search,
  Send,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Socket } from 'socket.io-client';
import {
  apiJson,
  fetchCurrentProfile,
  getDefaultPathForRole,
  getStoredToken,
  ProfileData,
} from '@/lib/api';
import { connectRealtimeSocket } from '@/lib/realtime';

interface ChatRoomItem {
  roomKey: string;
  name: string;
  subtitle: string;
  roomType: 'CLASS' | 'DIRECT';
  memberCount: number;
  lastMessage: string;
  lastSenderName: string;
  lastAt: string | null;
  unreadCount: number;
}

interface ChatMessageRecord {
  id: string;
  roomKey: string;
  roomType: 'CLASS' | 'DIRECT';
  senderId: string;
  senderName: string;
  senderRole: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

const QUICK_REPLIES = [
  'Dạ vâng, cảm ơn thầy/cô ạ!',
  'Gia đình đã nắm rõ thông tin.',
  'Nhờ thầy/cô hỗ trợ thêm giúp em ạ.',
];

const ROLE_BADGE: Record<string, string> = {
  SCHOOL_ADMIN: 'bg-blue-100 text-blue-800',
  SUPER_ADMIN: 'bg-blue-100 text-blue-800',
  TEACHER: 'bg-emerald-100 text-emerald-800',
  PARENT: 'bg-amber-100 text-amber-800',
  STUDENT: 'bg-indigo-100 text-indigo-800',
};

export default function RealtimeChatPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [rooms, setRooms] = useState<ChatRoomItem[]>([]);
  const [activeRoomKey, setActiveRoomKey] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const activeRoomRef = useRef<string>('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const loadRooms = useCallback(async () => {
    if (!getStoredToken()) {
      router.replace('/login?next=/chat');
      return;
    }
    setLoadingRooms(true);
    setError(null);
    try {
      const [me, res] = await Promise.all([
        fetchCurrentProfile(),
        apiJson<{ rooms: ChatRoomItem[] }>('/chat/rooms'),
      ]);
      setProfile(me);
      const roomList = res?.rooms ?? [];
      setRooms(roomList);
      if (roomList.length > 0 && !activeRoomRef.current) {
        activeRoomRef.current = roomList[0].roomKey;
        setActiveRoomKey(roomList[0].roomKey);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoadingRooms(false);
    }
  }, [router]);

  const loadMessages = useCallback(async (roomKey: string) => {
    if (!roomKey) return;
    setLoadingMessages(true);
    try {
      const res = await apiJson<{ messages: ChatMessageRecord[] }>(
        `/chat/rooms/${encodeURIComponent(roomKey)}/messages?limit=80`,
      );
      setMessages(res?.messages ?? []);
      await apiJson(`/chat/rooms/${encodeURIComponent(roomKey)}/read`, {
        method: 'PATCH',
      }).catch(() => null);
      setRooms((prev) =>
        prev.map((r) => (r.roomKey === roomKey ? { ...r, unreadCount: 0 } : r)),
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    void loadRooms();
    const socket = connectRealtimeSocket();
    socketRef.current = socket;

    if (socket) {
      socket.on('connect', () => {
        setWsConnected(true);
        if (activeRoomRef.current) {
          socket.emit('joinChatRoom', { roomKey: activeRoomRef.current });
        }
      });
      socket.on('disconnect', () => setWsConnected(false));
      socket.on('chat:message', (incoming: ChatMessageRecord) => {
        if (incoming.roomKey === activeRoomRef.current) {
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming],
          );
        }
        setRooms((prev) =>
          prev.map((r) =>
            r.roomKey === incoming.roomKey
              ? {
                  ...r,
                  lastMessage: incoming.content,
                  lastSenderName: incoming.senderName,
                  lastAt: incoming.createdAt,
                  unreadCount:
                    incoming.roomKey === activeRoomRef.current ? 0 : r.unreadCount + 1,
                }
              : r,
          ),
        );
      });
    }

    return () => {
      socket?.disconnect();
    };
  }, [loadRooms]);

  useEffect(() => {
    if (!activeRoomKey) return;
    activeRoomRef.current = activeRoomKey;
    socketRef.current?.emit('joinChatRoom', { roomKey: activeRoomKey });
    void loadMessages(activeRoomKey);
  }, [activeRoomKey, loadMessages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeRoomKey, messages.length]);

  const activeRoom = rooms.find((r) => r.roomKey === activeRoomKey) ?? rooms[0] ?? null;

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter(
      (r) => r.name.toLowerCase().includes(q) || r.subtitle.toLowerCase().includes(q),
    );
  }, [rooms, search]);

  const handleSend = async (textOverride?: string) => {
    const text = (textOverride ?? draft).trim();
    if (!text || !activeRoomKey) return;
    setSending(true);
    setError(null);
    try {
      const created = await apiJson<ChatMessageRecord>(
        `/chat/rooms/${encodeURIComponent(activeRoomKey)}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({ content: text }),
        },
      );
      setMessages((prev) => (prev.some((m) => m.id === created.id) ? prev : [...prev, created]));
      setRooms((prev) =>
        prev.map((r) =>
          r.roomKey === activeRoomKey
            ? {
                ...r,
                lastMessage: created.content,
                lastSenderName: created.senderName,
                lastAt: created.createdAt,
              }
            : r,
        ),
      );
      if (!textOverride) setDraft('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="bg-slate-900 text-white px-4 sm:px-8 py-3.5 border-b border-slate-800">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <GraduationCap className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-bold flex items-center gap-2">
                <span>Classo Realtime Chat</span>
                {wsConnected ? (
                  <span className="whitespace-nowrap inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                    <Wifi className="w-3 h-3" />
                    WebSocket Connected
                  </span>
                ) : (
                  <span className="whitespace-nowrap inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-700 text-slate-300 text-[10px] font-bold">
                    <WifiOff className="w-3 h-3" />
                    HTTP REST Sync
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-400">
                Đang đăng nhập: <strong className="text-slate-200">{profile?.fullName}</strong> (
                {profile?.currentRole}) · {profile?.currentSchool?.name}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push(getDefaultPathForRole(profile?.currentRole))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Về Cổng của tôi</span>
          </button>
        </div>
      </header>

      {/* Main Messenger Container */}
      <div className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 space-y-3">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[600px]">
          {/* Left Rooms Sidebar */}
          <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col">
            <div className="p-4 border-b border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-blue-600" />
                  Danh bạ &amp; Phòng Chat ({rooms.length})
                </h2>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm lớp, giáo viên hoặc phụ huynh..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {loadingRooms ? (
              <div className="p-10 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                <span>Đang tải danh bạ từ CSDL...</span>
              </div>
            ) : filteredRooms.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Không tìm thấy cuộc trò chuyện nào.
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                {filteredRooms.map((room) => {
                  const isActive = room.roomKey === activeRoomKey;
                  return (
                    <button
                      key={room.roomKey}
                      type="button"
                      onClick={() => setActiveRoomKey(room.roomKey)}
                      className={`w-full p-3.5 text-left transition flex items-start gap-3 ${
                        isActive ? 'bg-blue-50/80 border-l-4 border-l-blue-600' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          room.roomType === 'CLASS'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {room.roomType === 'CLASS' ? (
                          <Users className="w-4 h-4" />
                        ) : (
                          <Lock className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {room.name}
                          </span>
                          {room.unreadCount > 0 && (
                            <span className="inline-flex items-center whitespace-nowrap px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                              {room.unreadCount}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {room.lastMessage
                            ? `${room.lastSenderName}: ${room.lastMessage}`
                            : room.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Right Chat Area */}
          <section className="md:col-span-8 flex flex-col bg-slate-50/50">
            {activeRoom ? (
              <>
                <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <h1 className="text-sm font-bold text-slate-900">{activeRoom.name}</h1>
                    <p className="text-[11px] text-slate-500">{activeRoom.subtitle}</p>
                  </div>
                  <span className="inline-flex items-center whitespace-nowrap text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                    {activeRoom.roomType === 'CLASS' ? 'Nhóm Lớp' : 'Riêng tư 1-1'}
                  </span>
                </div>

                <div className="flex-1 p-5 space-y-3.5 overflow-y-auto max-h-[430px]">
                  {loadingMessages ? (
                    <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      <span>Đang tải tin nhắn từ PostgreSQL...</span>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400">
                      Chưa có tin nhắn nào trong phòng này. Hãy gửi lời chào đầu tiên!
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMine = msg.senderId === profile?.id;
                      const badgeCls =
                        ROLE_BADGE[msg.senderRole] || 'bg-slate-100 text-slate-700';
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div className="flex items-center gap-1.5 mb-1 px-1">
                            <span className="text-[11px] font-bold text-slate-700">
                              {msg.senderName}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${badgeCls}`}>
                              {msg.senderRole}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(msg.createdAt).toLocaleTimeString('vi-VN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <div
                            className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-xs ${
                              isMine
                                ? 'bg-blue-600 text-white rounded-tr-sm'
                                : 'bg-white text-slate-800 border border-slate-200/80 rounded-tl-sm'
                            }`}
                          >
                            {msg.content}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={endRef} />
                </div>

                <div className="p-3.5 bg-white border-t border-slate-200 space-y-2.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {QUICK_REPLIES.map((q) => (
                      <button
                        key={q}
                        type="button"
                        disabled={sending}
                        onClick={() => handleSend(q)}
                        className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-[11px] font-medium text-slate-600 whitespace-nowrap transition"
                      >
                        {q}
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleSend();
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={`Nhắn tin tới ${activeRoom.name}...`}
                      className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="submit"
                      disabled={sending || !draft.trim()}
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-sm inline-flex items-center gap-1.5 transition shadow-xs"
                    >
                      {sending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span>Gửi</span>
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
                Chọn một phòng trò chuyện bên trái để bắt đầu.
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
