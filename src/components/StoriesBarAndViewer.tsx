import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, Image as ImageIcon, Pencil, Plus, Send, Trash2, X } from 'lucide-react';
import type { StoryAudience, StoryItem } from '../../packages/shared-types';
import { PURLA_EMOJIS, formatRelativeTime } from '../../packages/shared-utils';
import { usePurla } from '../context/PurlaContext';
import {
  AvatarView,
  PlushArtwork,
  PlushButton,
  PlushEmojiGlyph,
  PlushIconButton,
  PlushSelect,
  PlushTextField,
} from './PlushPrimitives';

const STORY_BACKGROUNDS: Record<string, string> = {
  'velvet-raspberry': 'bg-gradient-to-br from-[#C94E83] via-[#A95778] to-[#321323] text-[#F7E8DC]',
  'deep-plum': 'bg-gradient-to-br from-[#321323] via-[#4d1e37] to-[#160A11] text-[#F7E8DC]',
  'soft-coral': 'bg-gradient-to-br from-[#F18BA7] via-[#C94E83] to-[#A95778] text-white',
  'muted-lavender': 'bg-gradient-to-br from-[#A99AC7] via-[#8b79ad] to-[#321323] text-white',
};

const STORY_STICKER_CHOICES = [
  PURLA_EMOJIS.find((e) => e.id === 'heart_raspberry')!,
  PURLA_EMOJIS.find((e) => e.id === 'teddy_cocoa')!,
  PURLA_EMOJIS.find((e) => e.id === 'flower_cherry')!,
  PURLA_EMOJIS.find((e) => e.id === 'crown_plush')!,
];

const STORY_REACT_CHOICES = [
  PURLA_EMOJIS.find((e) => e.id === 'heart_raspberry')!,
  PURLA_EMOJIS.find((e) => e.id === 'star_gold')!,
  PURLA_EMOJIS.find((e) => e.id === 'confetti_burst')!,
];

export function StoriesStrip() {
  const { api, token, user, showToast } = usePurla();
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [viewingIndex, setViewingIndex] = useState<number | null>(null);
  const [creatorOpen, setCreatorOpen] = useState(false);

  // Creator state
  const [mediaType, setMediaType] = useState<'text' | 'image'>('text');
  const [textContent, setTextContent] = useState('');
  const [bgStyle, setBgStyle] = useState('velvet-raspberry');
  const [caption, setCaption] = useState('');
  const [audience, setAudience] = useState<StoryAudience>('everyone');
  const [stickers, setStickers] = useState<string[]>([]);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [drawingMode, setDrawingMode] = useState(false);
  const [replyText, setReplyText] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  const loadStories = async () => {
    try {
      const res = await api.listStories();
      setStories(res.stories);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadStories();
  }, []);

  useEffect(() => {
    if (viewingIndex === null || stories.length === 0) return;
    const current = stories[viewingIndex];
    if (current) {
      api.viewStory(current.id).catch(() => {});
    }
    const timer = setTimeout(() => {
      setViewingIndex((idx) => {
        if (idx === null) return null;
        return idx + 1 < stories.length ? idx + 1 : null;
      });
    }, 6000);
    return () => clearTimeout(timer);
  }, [viewingIndex, stories.length]);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/media/upload', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    if (res.ok) {
      const data = await res.json();
      setUploadedImageUrl(data.attachment.url);
      setMediaType('image');
    } else {
      showToast('Failed to upload story image');
    }
  };

  const handleCreateStory = async (e: React.FormEvent) => {
    e.preventDefault();
    let finalMediaUrl = uploadedImageUrl;

    if (drawingMode && canvasRef.current && mediaType === 'text') {
      const form = new FormData();
      const blob = await new Promise<Blob | null>((resolve) => canvasRef.current!.toBlob(resolve, 'image/png'));
      if (blob) {
        form.append('file', new File([blob], 'story-sketch.png', { type: 'image/png' }));
        const res = await fetch('/api/media/upload', {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: form,
        });
        if (res.ok) {
          const data = await res.json();
          finalMediaUrl = data.attachment.url;
        }
      }
    }

    try {
      await api.createStory({
        mediaType: finalMediaUrl ? 'image' : mediaType,
        mediaUrl: finalMediaUrl,
        textContent,
        backgroundStyle: bgStyle,
        caption,
        stickers,
        audience,
        expiresHours: 24,
      });
      setCreatorOpen(false);
      setTextContent('');
      setCaption('');
      setStickers([]);
      setUploadedImageUrl(null);
      setDrawingMode(false);
      await loadStories();
      showToast('Story published for 24 hours');
    } catch (err: any) {
      showToast(err?.message || 'Unable to publish story');
    }
  };

  const currentStory = viewingIndex !== null ? stories[viewingIndex] : null;

  const handleReplyToStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentStory || !replyText.trim()) return;
    try {
      const convRes = await api.createDirectConversation(currentStory.authorId);
      await api.sendMessage({
        conversationId: convRes.conversation.id,
        body: `Replied to your story: "${replyText.trim()}"`,
      });
      setReplyText('');
      showToast(`Sent reply to ${currentStory.authorName}`);
    } catch (err: any) {
      showToast(err?.message || 'Could not send story reply');
    }
  };

  return (
    <>
      <div className="px-4 sm:px-6 py-2.5 border-b border-[#321323]/12 dark:border-[#F7E8DC]/10 plush-velvet-shell plush-nap flex items-center gap-3.5 overflow-x-auto">
        <button
          onClick={() => setCreatorOpen(true)}
          className="flex flex-col items-center gap-1 shrink-0 group cursor-pointer"
        >
          <div className="w-12 h-12 rounded-2xl plush-mat-embroidery flex items-center justify-center text-[#FFF3EA] group-hover:scale-105 transition-transform">
            <Plus className="w-5 h-5" />
          </div>
          <span className="text-[11px] font-semibold text-[#623D4E] dark:text-[#E3C7D3]">Add story</span>
        </button>

        {stories.map((s, idx) => (
          <button
            key={s.id}
            onClick={() => setViewingIndex(idx)}
            className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
          >
            <div
              className={`p-0.5 rounded-full ${
                s.viewedByMe ? 'bg-[#321323]/25 dark:bg-[#F7E8DC]/20' : 'plush-medallion'
              }`}
            >
              <AvatarView src={s.authorAvatar} name={s.authorName} size="md" embroidered={!s.viewedByMe} />
            </div>
            <span className="text-[11px] font-semibold max-w-[64px] truncate text-[#321323] dark:text-[#F7E8DC]">
              {s.authorId === user?.id ? 'You' : s.authorName.split(' ')[0]}
            </span>
          </button>
        ))}
      </div>

      {/* Story Viewer Modal */}
      {currentStory && viewingIndex !== null && (
        <div className="fixed inset-0 z-50 bg-[#160A11]/95 backdrop-blur-md flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="plush-animate-pop relative w-full max-w-md h-[620px] rounded-3xl overflow-hidden shadow-2xl border border-[#F7E8DC]/20 flex flex-col">
            <div className="absolute top-3 left-3 right-3 z-20 flex gap-1.5">
              {stories.map((st, idx) => (
                <div key={st.id} className="h-1.5 flex-1 rounded-full bg-white/25 overflow-hidden">
                  <div
                    className={`h-full bg-[#F7E8DC] transition-all ${
                      idx < viewingIndex ? 'w-full' : idx === viewingIndex ? 'w-full duration-[6000ms] ease-linear' : 'w-0'
                    }`}
                  />
                </div>
              ))}
            </div>

            <div className="absolute top-7 left-4 right-4 z-20 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <AvatarView src={currentStory.authorAvatar} name={currentStory.authorName} size="sm" />
                <div>
                  <p className="text-sm font-semibold">{currentStory.authorName}</p>
                  <p className="text-[11px] opacity-80">
                    {formatRelativeTime(currentStory.createdAt)} · {currentStory.audience.replace('_', ' ')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {currentStory.authorId === user?.id && (
                  <PlushIconButton
                    size="sm"
                    variant="danger"
                    onClick={async () => {
                      await api.deleteStory(currentStory.id);
                      setViewingIndex(null);
                      loadStories();
                      showToast('Story deleted');
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </PlushIconButton>
                )}
                <PlushIconButton size="sm" variant="velvet" onClick={() => setViewingIndex(null)}>
                  <X className="w-4 h-4" />
                </PlushIconButton>
              </div>
            </div>

            <div
              className={`flex-1 flex flex-col items-center justify-center p-8 relative ${
                STORY_BACKGROUNDS[currentStory.backgroundStyle] || STORY_BACKGROUNDS['velvet-raspberry']
              }`}
            >
              {currentStory.mediaUrl ? (
                <img
                  src={currentStory.mediaUrl}
                  alt={currentStory.caption || 'Story'}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : null}

              <div className="relative z-10 text-center space-y-4">
                {currentStory.textContent && (
                  <p className="font-display font-bold text-2xl leading-snug drop-shadow-sm">{currentStory.textContent}</p>
                )}
                {currentStory.stickers.length > 0 && (
                  <div className="flex justify-center gap-2.5">
                    {currentStory.stickers.map((tk, i) => (
                      <PlushEmojiGlyph key={i} token={tk} size={34} />
                    ))}
                  </div>
                )}
              </div>

              {currentStory.caption && (
                <div className="absolute bottom-20 left-4 right-4 z-10 p-3 rounded-2xl plush-panel text-white text-xs text-center">
                  {currentStory.caption}
                </div>
              )}

              <button
                onClick={() => setViewingIndex((i) => (i && i > 0 ? i - 1 : 0))}
                aria-label="Previous story"
                className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full plush-cushion text-white cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewingIndex((i) => (i !== null && i + 1 < stories.length ? i + 1 : null))}
                aria-label="Next story"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full plush-cushion text-white cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 plush-velvet-shell text-white space-y-2">
              <div className="flex items-center justify-between text-xs text-[#E3C7D3]">
                <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                  <Eye className="w-3.5 h-3.5" /> {currentStory.viewsCount} views
                </span>
                <div className="flex gap-1.5">
                  {STORY_REACT_CHOICES.map((em) => (
                    <button
                      key={em.id}
                      onClick={() => api.reactStory(currentStory.id, em.token).then(loadStories)}
                      className="p-1.5 rounded-full plush-cushion plush-btn cursor-pointer"
                    >
                      <PlushArtwork kind={em.artwork} size={18} />
                    </button>
                  ))}
                </div>
              </div>

              {currentStory.authorId !== user?.id && (
                <form onSubmit={handleReplyToStory} className="flex items-center gap-2">
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Reply to ${currentStory.authorName}...`}
                    className="flex-1 rounded-full px-3.5 py-2 text-xs plush-felt-inset text-white placeholder:text-white/55 outline-none"
                  />
                  <PlushButton type="submit" size="sm">
                    <Send className="w-3.5 h-3.5" />
                  </PlushButton>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Story Creator Modal */}
      {creatorOpen && (
        <div className="fixed inset-0 z-50 bg-[#14050D]/65 backdrop-blur-md flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleCreateStory} className="plush-animate-pop plush-panel rounded-3xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">Create 24-Hour Story</h3>
              <PlushIconButton type="button" size="sm" variant="velvet" onClick={() => setCreatorOpen(false)}>
                <X className="w-4 h-4" />
              </PlushIconButton>
            </div>

            <div className="flex gap-2">
              <label className="px-3.5 py-2 rounded-2xl plush-cushion plush-btn text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <ImageIcon className="w-4 h-4" />
                Upload Photo
                <input type="file" accept="image/*" className="hidden" onChange={handleImagePick} />
              </label>
              <PlushButton
                type="button"
                size="sm"
                variant={drawingMode ? 'primary' : 'secondary'}
                onClick={() => setDrawingMode(!drawingMode)}
              >
                <Pencil className="w-4 h-4" /> Draw Sketch
              </PlushButton>
            </div>

            <div className={`relative rounded-3xl p-6 min-h-[190px] flex flex-col justify-center ${STORY_BACKGROUNDS[bgStyle]}`}>
              {uploadedImageUrl && (
                <img src={uploadedImageUrl} alt="Story upload" className="w-full max-h-44 object-cover rounded-2xl mb-3" />
              )}
              <textarea
                rows={3}
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                placeholder="Write a warm update..."
                className="w-full bg-transparent text-center font-display font-bold text-xl placeholder:text-white/60 outline-none resize-none"
              />
              {drawingMode && (
                <canvas
                  ref={canvasRef}
                  width={360}
                  height={140}
                  onMouseDown={(e) => {
                    isDrawingRef.current = true;
                    const ctx = canvasRef.current?.getContext('2d');
                    const rect = canvasRef.current?.getBoundingClientRect();
                    if (ctx && rect) {
                      ctx.strokeStyle = '#F7E8DC';
                      ctx.lineWidth = 3;
                      ctx.lineCap = 'round';
                      ctx.beginPath();
                      ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
                    }
                  }}
                  onMouseMove={(e) => {
                    if (!isDrawingRef.current) return;
                    const ctx = canvasRef.current?.getContext('2d');
                    const rect = canvasRef.current?.getBoundingClientRect();
                    if (ctx && rect) {
                      ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
                      ctx.stroke();
                    }
                  }}
                  onMouseUp={() => {
                    isDrawingRef.current = false;
                  }}
                  className="mt-2 rounded-xl border border-white/30 bg-black/15 cursor-crosshair mx-auto"
                />
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {Object.keys(STORY_BACKGROUNDS).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setBgStyle(k)}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer ${STORY_BACKGROUNDS[k]} ${
                      bgStyle === k ? 'border-[#FFF5EE] scale-110' : 'border-transparent'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                {STORY_STICKER_CHOICES.map((st) => {
                  const active = stickers.includes(st.token);
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() =>
                        setStickers((prev) =>
                          prev.includes(st.token) ? prev.filter((x) => x !== st.token) : [...prev, st.token]
                        )
                      }
                      className={`p-1.5 rounded-2xl plush-btn cursor-pointer ${
                        active ? 'plush-medallion' : 'plush-cushion'
                      }`}
                    >
                      <PlushArtwork kind={st.artwork} size={22} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <PlushTextField
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Caption (optional)"
              />
              <PlushSelect
                value={audience}
                onChange={(val) => setAudience(val)}
                options={[
                  { value: 'everyone', label: 'Audience: Everyone' },
                  { value: 'contacts', label: 'Audience: Contacts only' },
                  { value: 'close_friends', label: 'Audience: Close friends' },
                ]}
              />
            </div>

            <div className="flex justify-end gap-2">
              <PlushButton type="button" variant="secondary" onClick={() => setCreatorOpen(false)}>
                Cancel
              </PlushButton>
              <PlushButton type="submit">Share Story</PlushButton>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
