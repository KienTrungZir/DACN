'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  Lock,
  MessageSquare,
  Search,
  Send,
  Users,
  Wifi,
} from 'lucide-react';
import {
  appendDemoChatMessage,
  DEFAULT_DEMO_CHAT_ROOMS,
  DemoChatMessage,
  DemoChatRole,
  loadDemoChatMessages,
} from '@/lib/demo-sync';

const PERSONAS: Record<DemoChatRole, { label: string; senderName: string; badgeClass: string }> = {
  TEACHER: {
    label: 'Giáo viên (GVCN)',
    senderName: 'GVCN Nguyễn Văn A',
    badgeClass: 'bg-emerald-100 text-emerald-800',
  },
  PARENT: {
    label: 'Phụ huynh',
    senderName: 'PH Trần Văn B',
    badgeClass: 'bg-amber-100 text-amber-800',
  },
  STUDENT: {
    label: 'Học sinh',
    senderName: 'Trần Văn C (HS)',
    badgeClass: 'bg-indigo-100 text-indigo-800',
  },
};

const QUICK_REPLIES = [
  'Dạ vâng, cảm ơn thầy/cô ạ!',
  'Gia đình đã nắm rõ lịch họp lớp.',
  'Nhờ thầy/cô gửi lại giúp đề cương ôn tập ạ.',
];

export default function RealtimeChatPage() {
  const [messages, setMessages] = useState<DemoChatMessage[]>([]);
  const [activeRoomKey, setActiveRoomKey] = useState<string>(DEFAULT_DEMO_CHAT_ROOMS[0].roomKey);
  const [persona, setPersona] = useState<DemoChatRole>('PARENT');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const refresh = () => setMessages(loadDemoChatMessages());
    refresh();
    window.addEventListener('classo:chat-updated', refresh);
    return () => window.removeEventListener('classo:chat-updated', refresh);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeRoomKey, messages.length]);

  const activeRoom =
    DEFAULT_DEMO_CHAT_ROOMS.find((r) => r.roomKey === activeRoomKey) ?? DEFAULT_DEMO_CHAT_ROOMS[0];

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return DEFAULT_DEMO_CHAT_ROOMS;
    return DEFAULT_DEMO_CHAT_ROOMS.filter(
      (r) => r.name.toLowerCase().includes(q) || r.subtitle.toLowerCase().includes(q),
    );
  }, [search]);

  const roomMessages = useMemo(
    () => messages.filter((m) => m.roomKey === activeRoomKey),
    [messages, activeRoomKey],
  );

  const handleSend = (textOverride?: string) => {
    const text = (textOverride ?? draft).trim();
    if (!text) return;
    const next = appendDemoChatMessage({
      roomKey: activeRoomKey,
      senderName: PERSONAS[persona].senderName,
      senderRole: persona,
      content: text,
    });
    setMessages(next);
    if (!textOverride) setDraft('');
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
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                  <Wifi className="w-3 h-3" />
                  WebSocket Online
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Chat Lớp học &amp; Chat 1-1 GV – Phụ huynh (Bảo mật đa trường)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href="/admin/classes"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-blue-300 transition"
            >
              BGH
            </Link>
            <Link
              href="/teacher/attendance"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-300 transition"
            >
              Giáo Viên
            </Link>
            <Link
              href="/parent"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-amber-300 transition"
            >
              Phụ Huynh
            </Link>
            <Link
              href="/student"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-indigo-300 transition"
            >
              Học Sinh
            </Link>
          </div>
        </div>
      </header>

      {/* Main Messenger Container */}
      <div className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[600px]">
          {/* Left Rooms Sidebar */}
          <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col">
            <div className="p-4 border-b border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-blue-600" />
                  Hội thoại ({DEFAULT_DEMO_CHAT_ROOMS.length})
                </h2>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm lớp hoặc phụ huynh..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {filteredRooms.map((room) => {
                const lastMsg = [...messages]
                  .reverse()
                  .find((m) => m.roomKey === room.roomKey);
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
                        {lastMsg && (
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {lastMsg.createdAt}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {lastMsg ? `${lastMsg.senderName}: ${lastMsg.content}` : room.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Chat Area */}
          <section className="md:col-span-8 flex flex-col bg-slate-50/50">
            {/* Room Header + Role Switcher for Demo */}
            <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-sm font-bold text-slate-900">{activeRoom.name}</h1>
                <p className="text-[11px] text-slate-500">{activeRoom.subtitle}</p>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">
                  Đang nhắn với tư cách:
                </span>
                {(Object.keys(PERSONAS) as DemoChatRole[]).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setPersona(role)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                      persona === role
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {PERSONAS[role].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 p-5 space-y-3.5 overflow-y-auto max-h-[430px]">
              {roomMessages.map((msg) => {
                const isMine = msg.senderRole === persona;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-1.5 mb-1 px-1">
                      <span className="text-[11px] font-bold text-slate-700">{msg.senderName}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          PERSONAS[msg.senderRole].badgeClass
                        }`}
                      >
                        {msg.senderRole}
                      </span>
                      <span className="text-[10px] text-slate-400">{msg.createdAt}</span>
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
              })}
              <div ref={endRef} />
            </div>

            {/* Quick Replies & Input */}
            <div className="p-3.5 bg-white border-t border-slate-200 space-y-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {QUICK_REPLIES.map((q) => (
                  <button
                    key={q}
                    type="button"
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
                  handleSend();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Nhắn tin vào ${activeRoom.name} với tư cách ${PERSONAS[persona].senderName}...`}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm inline-flex items-center gap-1.5 transition shadow-xs"
                >
                  <Send className="w-4 h-4" />
                  <span>Gửi</span>
                </button>
              </form>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
