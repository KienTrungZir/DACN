'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  Heart,
  MessageCircle,
  Newspaper,
  Pin,
  Plus,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  DemoFeedPost,
  loadDemoFeedPosts,
  saveDemoFeedPosts,
} from '@/lib/demo-sync';

const ALL_TAGS = ['Tất cả', 'Sự kiện', 'Học tập', 'Câu lạc bộ', 'Thi đua'];

export default function SchoolFeedPage() {
  const [posts, setPosts] = useState<DemoFeedPost[]>([]);
  const [selectedTag, setSelectedTag] = useState('Tất cả');
  const [showComposer, setShowComposer] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tag, setTag] = useState('Sự kiện');
  const [pinned, setPinned] = useState(false);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    const refresh = () => setPosts(loadDemoFeedPosts());
    refresh();
    window.addEventListener('classo:feed-updated', refresh);
    return () => window.removeEventListener('classo:feed-updated', refresh);
  }, []);

  const filteredPosts = useMemo(() => {
    const base =
      selectedTag === 'Tất cả' ? posts : posts.filter((p) => p.tags.includes(selectedTag));
    return [...base].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [posts, selectedTag]);

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const now = new Date();
    const createdAt = `${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1,
    ).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes(),
    ).padStart(2, '0')}`;
    const newPost: DemoFeedPost = {
      id: `feed-${Date.now()}`,
      title: title.trim(),
      content: content.trim(),
      tags: [tag],
      pinned,
      authorName: 'Ban Giám Hiệu — THPT Chu Văn An',
      authorRole: 'SCHOOL_ADMIN',
      likes: 0,
      likedByMe: false,
      comments: [],
      createdAt,
    };
    const next = [newPost, ...posts];
    saveDemoFeedPosts(next);
    setPosts(next);
    setTitle('');
    setContent('');
    setPinned(false);
    setShowComposer(false);
  };

  const handleToggleLike = (postId: string) => {
    const next = posts.map((p) => {
      if (p.id !== postId) return p;
      const liked = !p.likedByMe;
      return { ...p, likedByMe: liked, likes: Math.max(0, p.likes + (liked ? 1 : -1)) };
    });
    saveDemoFeedPosts(next);
    setPosts(next);
  };

  const handleAddComment = (postId: string) => {
    const text = (commentInputs[postId] ?? '').trim();
    if (!text) return;
    const now = new Date();
    const createdAt = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes(),
    ).padStart(2, '0')} hôm nay`;
    const next = posts.map((p) => {
      if (p.id !== postId) return p;
      return {
        ...p,
        comments: [
          ...p.comments,
          {
            id: `cmt-${Date.now()}`,
            authorName: 'Thành viên THPT Chu Văn An',
            authorRole: 'PARENT',
            content: text,
            createdAt,
          },
        ],
      };
    });
    saveDemoFeedPosts(next);
    setPosts(next);
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      {/* Header */}
      <div className="bg-slate-900 text-white pt-6 pb-8 px-4 sm:px-8">
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                <GraduationCap className="w-4 h-4 text-white" />
              </div>
              <span className="text-xs font-bold tracking-wider text-blue-400 uppercase">
                CLASSO SCHOOL FEED
              </span>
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

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2.5">
                <Newspaper className="w-7 h-7 text-blue-400" />
                Bảng tin Trường THPT Chu Văn An
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Cập nhật sự kiện, phong trào thi đua, hoạt động Câu lạc bộ &amp; tin tức toàn trường.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowComposer((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs sm:text-sm font-bold text-white transition shadow-sm w-fit"
            >
              <Plus className="w-4 h-4" />
              {showComposer ? 'Đóng khung đăng bài' : 'Đăng bài mới (BGH / GV)'}
            </button>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="max-w-4xl mx-auto px-4 sm:px-8 -mt-4 space-y-5">
        {/* Composer */}
        {showComposer && (
          <form
            onSubmit={handleCreatePost}
            className="bg-white rounded-2xl border border-blue-200 shadow-sm p-5 space-y-3.5"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>Tạo bài viết mới lên Bảng tin</span>
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tiêu đề bài viết..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-blue-500"
            />
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Nội dung chi tiết sự kiện, thành tích hoặc hoạt động CLB..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-blue-500"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <select
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold"
                >
                  {ALL_TAGS.filter((t) => t !== 'Tất cả').map((t) => (
                    <option key={t} value={t}>
                      Chủ đề: {t}
                    </option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pinned}
                    onChange={(e) => setPinned(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Ghim lên đầu bảng tin
                </label>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
              >
                <Send className="w-3.5 h-3.5" />
                Xuất bản ngay
              </button>
            </div>
          </form>
        )}

        {/* Tag Filters */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-2 flex items-center gap-1.5 overflow-x-auto">
          {ALL_TAGS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSelectedTag(t)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                selectedTag === t
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Feed Posts */}
        <div className="space-y-4">
          {filteredPosts.map((post) => (
            <article
              key={post.id}
              className={`bg-white rounded-2xl border shadow-xs p-5 space-y-3.5 ${
                post.pinned ? 'border-blue-200 ring-1 ring-blue-100' : 'border-slate-200/80'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {post.pinned && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[11px] font-bold">
                      <Pin className="w-3 h-3" />
                      ĐÃ GHIM
                    </span>
                  )}
                  {post.tags.map((t) => (
                    <span
                      key={t}
                      className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold"
                    >
                      #{t}
                    </span>
                  ))}
                  <span className="text-xs font-semibold text-slate-500">{post.authorName}</span>
                </div>
                <span className="text-xs text-slate-400">{post.createdAt}</span>
              </div>

              <h2 className="text-lg font-bold text-slate-900">{post.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{post.content}</p>

              {/* Actions */}
              <div className="pt-2 border-t border-slate-100 flex items-center gap-5">
                <button
                  type="button"
                  onClick={() => handleToggleLike(post.id)}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold transition ${
                    post.likedByMe ? 'text-rose-600' : 'text-slate-500 hover:text-rose-600'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${post.likedByMe ? 'fill-rose-500' : ''}`} />
                  <span>{post.likes} lượt thích</span>
                </button>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <MessageCircle className="w-4 h-4" />
                  <span>{post.comments.length} bình luận</span>
                </span>
              </div>

              {/* Comments */}
              {post.comments.length > 0 && (
                <div className="space-y-2 pt-1">
                  {post.comments.map((c) => (
                    <div key={c.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-800">{c.authorName}</span>
                        <span className="text-slate-400">{c.createdAt}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">{c.content}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Add Comment */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={commentInputs[post.id] ?? ''}
                  onChange={(e) =>
                    setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddComment(post.id);
                    }
                  }}
                  placeholder="Viết bình luận..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => handleAddComment(post.id)}
                  className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
                >
                  Gửi
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
