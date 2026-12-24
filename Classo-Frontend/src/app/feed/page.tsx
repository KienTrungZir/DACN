'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  GraduationCap,
  Heart,
  Loader2,
  MessageCircle,
  Newspaper,
  Pin,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  apiJson,
  fetchCurrentProfile,
  getDefaultPathForRole,
  getStoredToken,
  ProfileData,
} from '@/lib/api';
import { connectRealtimeSocket } from '@/lib/realtime';

interface FeedComment {
  id: string;
  userId: string;
  authorName: string;
  authorRole: string;
  content: string;
  createdAt: string;
}

interface FeedPostItem {
  id: string;
  title: string;
  content: string;
  tags: string[];
  pinned: boolean;
  authorId: string;
  authorName: string;
  likeCount: number;
  likedByMe: boolean;
  comments: FeedComment[];
  createdAt: string;
}

const ALL_TAGS = ['Tất cả', 'Sự kiện', 'Học tập', 'Câu lạc bộ', 'Thi đua'];

export default function SchoolFeedPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [posts, setPosts] = useState<FeedPostItem[]>([]);
  const [selectedTag, setSelectedTag] = useState('Tất cả');
  const [showComposer, setShowComposer] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tag, setTag] = useState('Sự kiện');
  const [pinned, setPinned] = useState(false);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFeed = useCallback(async () => {
    if (!getStoredToken()) {
      router.replace('/login?next=/feed');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [me, res] = await Promise.all([
        fetchCurrentProfile(),
        apiJson<{ items: FeedPostItem[] }>('/feed?limit=40'),
      ]);
      setProfile(me);
      setPosts(res?.items ?? []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadFeed();
    const socket = connectRealtimeSocket();
    socket?.on('feed:new', () => {
      void loadFeed();
    });
    return () => {
      socket?.disconnect();
    };
  }, [loadFeed]);

  const canPublish =
    profile?.currentRole === 'SCHOOL_ADMIN' ||
    profile?.currentRole === 'SUPER_ADMIN' ||
    profile?.currentRole === 'TEACHER';

  const isAdmin =
    profile?.currentRole === 'SCHOOL_ADMIN' || profile?.currentRole === 'SUPER_ADMIN';

  const filteredPosts = useMemo(() => {
    if (selectedTag === 'Tất cả') return posts;
    return posts.filter((p) => p.tags.includes(selectedTag));
  }, [posts, selectedTag]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiJson('/feed', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          tags: [tag],
          pinned: isAdmin ? pinned : false,
        }),
      });
      setTitle('');
      setContent('');
      setPinned(false);
      setShowComposer(false);
      await loadFeed();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLike = async (postId: string) => {
    try {
      const res = await apiJson<{ id: string; liked: boolean; likeCount: number }>(
        `/feed/${postId}/like`,
        { method: 'POST' },
      );
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, likedByMe: res.liked, likeCount: res.likeCount } : p,
        ),
      );
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleAddComment = async (postId: string) => {
    const text = (commentInputs[postId] ?? '').trim();
    if (!text) return;
    try {
      const newCmt = await apiJson<FeedComment>(`/feed/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: text }),
      });
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, newCmt] } : p)),
      );
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!window.confirm('Xác nhận xóa bài viết này khỏi Bảng tin trường?')) return;
    try {
      await apiJson(`/feed/${postId}`, { method: 'DELETE' });
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (err) {
      setError((err as Error).message);
    }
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

            <button
              type="button"
              onClick={() => router.push(getDefaultPathForRole(profile?.currentRole))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay về Cổng của tôi ({profile?.fullName || ''})</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2.5">
                <Newspaper className="w-7 h-7 text-blue-400" />
                Bảng tin {profile?.currentSchool?.name || 'Trường học'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Cập nhật sự kiện, phong trào thi đua &amp; hoạt động Câu lạc bộ trực tiếp từ PostgreSQL.
              </p>
            </div>

            {canPublish && (
              <button
                type="button"
                onClick={() => setShowComposer((v) => !v)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs sm:text-sm font-bold text-white transition shadow-sm w-fit"
              >
                <Plus className="w-4 h-4" />
                {showComposer ? 'Đóng khung đăng bài' : 'Đăng bài mới'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="max-w-4xl mx-auto px-4 sm:px-8 -mt-4 space-y-5">
        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {showComposer && canPublish && (
          <form
            onSubmit={handleCreatePost}
            className="bg-white rounded-2xl border border-blue-200 shadow-sm p-5 space-y-3.5"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>Tạo bài viết mới lên Bảng tin ({profile?.fullName})</span>
            </div>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tiêu đề bài viết..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-blue-500"
            />
            <textarea
              rows={3}
              required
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
                {isAdmin && (
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pinned}
                      onChange={(e) => setPinned(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    Ghim lên đầu bảng tin
                  </label>
                )}
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-xs font-bold transition"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Xuất bản vào DB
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
        {loading ? (
          <div className="bg-white py-16 rounded-2xl border border-slate-200/80 flex items-center justify-center gap-2 text-slate-500 text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            <span>Đang tải bảng tin trường từ PostgreSQL...</span>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-slate-200/80 text-center text-slate-400 text-sm">
            Chưa có bài viết nào trong chủ đề này.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPosts.map((post) => {
              const canDelete = isAdmin || post.authorId === profile?.id;
              return (
                <article
                  key={post.id}
                  className={`bg-white rounded-2xl border shadow-xs p-5 space-y-3.5 ${
                    post.pinned ? 'border-blue-200 ring-1 ring-blue-100' : 'border-slate-200/80'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      {post.pinned && (
                        <span className="whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[11px] font-bold">
                          <Pin className="w-3 h-3" />
                          ĐÃ GHIM
                        </span>
                      )}
                      {post.tags.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold"
                        >
                          #{t}
                        </span>
                      ))}
                      <span className="text-xs font-semibold text-slate-500">
                        {post.authorName}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">
                        {new Date(post.createdAt).toLocaleString('vi-VN')}
                      </span>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          title="Xóa bài viết"
                          className="p-1 text-slate-400 hover:text-rose-600 rounded transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900">{post.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{post.content}</p>

                  <div className="pt-2 border-t border-slate-100 flex items-center gap-5">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(post.id)}
                      className={`inline-flex items-center gap-1.5 text-xs font-bold transition ${
                        post.likedByMe ? 'text-rose-600' : 'text-slate-500 hover:text-rose-600'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${post.likedByMe ? 'fill-rose-500' : ''}`} />
                      <span>{post.likeCount} lượt thích</span>
                    </button>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                      <MessageCircle className="w-4 h-4" />
                      <span>{post.comments.length} bình luận</span>
                    </span>
                  </div>

                  {post.comments.length > 0 && (
                    <div className="space-y-2 pt-1">
                      {post.comments.map((c) => (
                        <div key={c.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-slate-800">{c.authorName}</span>
                            <span className="text-slate-400">
                              {new Date(c.createdAt).toLocaleString('vi-VN')}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">{c.content}</p>
                        </div>
                      ))}
                    </div>
                  )}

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
                          void handleAddComment(post.id);
                        }
                      }}
                      placeholder={`Bình luận với tên ${profile?.fullName || ''}...`}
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
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
