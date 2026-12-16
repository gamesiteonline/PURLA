import React, { useState } from 'react';
import {
  Check,
  CheckCheck,
  Copy,
  Edit3,
  FileText,
  Forward,
  MapPin,
  Pin,
  Reply,
  Smile,
  Star,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { ChatMessage } from '../../../packages/shared-types';
import {
  PURLA_EMOJIS,
  PURLA_STICKERS,
  formatBytes,
  type PlushEmojiItem,
  type PlushStickerItem,
} from '../../../packages/shared-utils';
import { PlushCheckbox, PlushMediaControls } from './PlushControls';
import { PlushArtwork, PlushEmojiPicker, PlushReaction } from './PlushEmojiSystem';

function parseStickerToken(body: string): PlushStickerItem | null {
  const m = body.trim().match(/^\[STICKER:([a-z0-9_]+)\]$/i);
  if (!m) return null;
  return PURLA_STICKERS.find((s) => s.id === m[1]) || null;
}

export function PlushMessageBubble({
  msg,
  mine,
  isGroup,
  selectionMode,
  selected,
  onToggleSelect,
  onReact,
  onReply,
  onForward,
  onCopy,
  onToggleStar,
  onTogglePin,
  onEdit,
  onDelete,
}: {
  msg: ChatMessage;
  mine: boolean;
  isGroup: boolean;
  selectionMode?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
  onReact: (emojiToken: string) => void;
  onReply: () => void;
  onForward: () => void;
  onCopy: () => void;
  onToggleStar: () => void;
  onTogglePin: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [quickBarOpen, setQuickBarOpen] = useState(false);
  const [fullPickerOpen, setFullPickerOpen] = useState(false);
  const sticker = !msg.deletedAt ? parseStickerToken(msg.body) : null;
  const quickEmojis = PURLA_EMOJIS.slice(0, 6);

  return (
    <div className={`group flex items-end gap-2.5 ${mine ? 'justify-end' : 'justify-start'}`}>
      {selectionMode && onToggleSelect && (
        <div className="pb-2 shrink-0">
          <PlushCheckbox checked={Boolean(selected)} onChange={onToggleSelect} />
        </div>
      )}

      <div className={`flex flex-col max-w-[84%] sm:max-w-[70%] ${mine ? 'items-end' : 'items-start'}`}>
        {isGroup && !mine && (
          <span className="text-[11px] font-semibold text-[#8C6D7B] dark:text-[#D4B7C3] mb-1 ml-1">
            {msg.senderName}
          </span>
        )}

        {sticker ? (
          <div
            className={`plush-animate-pop rounded-3xl p-4 flex flex-col items-center gap-2 text-center shadow-xl ${
              sticker.bgTone === 'fur'
                ? 'plush-mat-fur'
                : sticker.bgTone === 'satin'
                  ? 'plush-mat-satin text-[#321323]'
                  : sticker.bgTone === 'embroidery'
                    ? 'plush-mat-embroidery text-white'
                    : 'plush-cushion text-[#321323] dark:text-[#F7E8DC]'
            }`}
          >
            <PlushArtwork kind={sticker.artwork} size={78} />
            <div className="space-y-0.5">
              <p className="font-display font-bold text-xs">{sticker.label}</p>
              <p className="text-[11px] opacity-80">{sticker.caption}</p>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-mono-tabular opacity-80 pt-1">
              <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              {mine &&
                (msg.status === 'read' ? (
                  <CheckCheck className="w-3.5 h-3.5" />
                ) : msg.status === 'delivered' ? (
                  <CheckCheck className="w-3.5 h-3.5 opacity-75" />
                ) : (
                  <Check className="w-3.5 h-3.5 opacity-75" />
                ))}
            </div>
          </div>
        ) : (
          <div
            className={`relative rounded-[24px] px-4 py-3 text-sm transition-transform ${
              mine ? 'plush-bubble-out rounded-br-md' : 'plush-bubble-in rounded-bl-md'
            } ${selected ? 'ring-2 ring-[#F18BA7]' : ''}`}
          >
            {msg.forwardedFrom && (
              <p className={`text-[11px] italic mb-1 ${mine ? 'text-white/85' : 'text-[#8C6D7B]'}`}>
                Forwarded from {msg.forwardedFrom}
              </p>
            )}

            {msg.replyToPreview && (
              <div
                className={`mb-2 px-3 py-2 rounded-2xl text-xs border-l-[3px] border-[#F18BA7] ${
                  mine
                    ? 'bg-black/22 text-white/95'
                    : 'plush-stitch text-[#321323] dark:text-[#F7E8DC]'
                }`}
              >
                <p className="font-semibold">{msg.replyToPreview.senderName}</p>
                <p className="truncate opacity-85">
                  {parseStickerToken(msg.replyToPreview.body)?.label || msg.replyToPreview.body}
                </p>
              </div>
            )}

            {msg.attachments.map((att) => (
              <div key={att.id} className="mb-2.5">
                {att.kind === 'image' ? (
                  <div className="rounded-2xl overflow-hidden border-2 border-white/25 shadow-md">
                    <img
                      src={att.url}
                      alt={att.fileName}
                      referrerPolicy="no-referrer"
                      className="max-h-64 w-full object-cover"
                    />
                  </div>
                ) : att.kind === 'video' ? (
                  <div className="rounded-2xl overflow-hidden border-2 border-white/25 shadow-md">
                    <video src={att.url} controls className="max-h-64 w-full" />
                  </div>
                ) : att.kind === 'audio' || att.kind === 'voice_note' ? (
                  <PlushMediaControls
                    src={att.url}
                    title={att.kind === 'voice_note' ? 'Voice Message' : att.fileName}
                    durationSeconds={att.durationSeconds}
                    inverted={mine}
                  />
                ) : (
                  <a
                    href={att.url}
                    download={att.fileName}
                    className={`flex items-center gap-2.5 p-3 rounded-2xl text-xs transition-opacity hover:opacity-90 ${
                      mine
                        ? 'bg-black/22 text-white border border-white/15'
                        : 'plush-mat-embroidery text-white'
                    }`}
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    <span className="truncate font-medium">{att.fileName}</span>
                    <span className="font-mono-tabular opacity-80 shrink-0">{formatBytes(att.sizeBytes)}</span>
                  </a>
                )}
              </div>
            ))}

            {msg.locationShare && (
              <div
                className={`mb-2 p-3 rounded-2xl text-xs flex items-center gap-2.5 ${
                  mine ? 'bg-black/22 text-white' : 'plush-felt-inset text-[#321323] dark:text-[#F7E8DC]'
                }`}
              >
                <span className="w-8 h-8 rounded-full plush-mat-satin flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </span>
                <div>
                  <p className="font-semibold">{msg.locationShare.label}</p>
                  <p className="font-mono-tabular text-[11px] opacity-80">
                    {msg.locationShare.lat}, {msg.locationShare.lng}
                  </p>
                </div>
              </div>
            )}

            {msg.contactShare && (
              <div
                className={`mb-2 p-3 rounded-2xl text-xs flex items-center gap-2.5 ${
                  mine ? 'bg-black/22 text-white' : 'plush-felt-inset text-[#321323] dark:text-[#F7E8DC]'
                }`}
              >
                <span className="w-8 h-8 rounded-full plush-mat-satin flex items-center justify-center shrink-0">
                  <UserPlus className="w-4 h-4" />
                </span>
                <div>
                  <p className="font-semibold">{msg.contactShare.displayName}</p>
                  <p className="opacity-80">@{msg.contactShare.username}</p>
                </div>
              </div>
            )}

            {msg.body && <p className="whitespace-pre-wrap break-words leading-relaxed">{msg.body}</p>}

            <div
              className={`mt-1.5 flex items-center justify-end gap-1.5 text-[10px] font-mono-tabular ${
                mine ? 'text-white/85' : 'text-[#8C6D7B] dark:text-[#D4B7C3]'
              }`}
            >
              {msg.isStarred && <Star className="w-2.5 h-2.5 fill-current text-[#FFD584]" />}
              {msg.isPinned && <Pin className="w-2.5 h-2.5" />}
              {msg.editedAt && <span>Edited</span>}
              <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              {mine && (
                <span title={`Status: ${msg.status}`}>
                  {msg.status === 'read' ? (
                    <CheckCheck className="w-3.5 h-3.5 text-[#FFF0DB]" />
                  ) : msg.status === 'delivered' ? (
                    <CheckCheck className="w-3.5 h-3.5 opacity-80" />
                  ) : (
                    <Check className="w-3.5 h-3.5 opacity-80" />
                  )}
                </span>
              )}
            </div>
          </div>
        )}

        {/* 3D Plush Reactions Row */}
        {msg.reactions.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {msg.reactions.map((rx) => (
              <PlushReaction
                key={rx.emoji}
                emojiToken={rx.emoji}
                count={rx.count}
                active={rx.userReacted}
                onClick={() => onReact(rx.emoji)}
              />
            ))}
          </div>
        )}

        {/* Plush Action Toolbar */}
        {!msg.deletedAt && (
          <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-1 mt-1 px-2 py-1 rounded-full plush-cushion text-[#684A58] dark:text-[#E3C7D3]">
            <button
              type="button"
              onClick={() => {
                setQuickBarOpen((o) => !o);
                setFullPickerOpen(false);
              }}
              title="React with plush emoji"
              className="p-1 rounded-full hover:bg-black/10 cursor-pointer"
            >
              <Smile className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={onReply} title="Reply" className="p-1 rounded-full hover:bg-black/10 cursor-pointer">
              <Reply className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={onForward} title="Forward" className="p-1 rounded-full hover:bg-black/10 cursor-pointer">
              <Forward className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={onCopy} title="Copy" className="p-1 rounded-full hover:bg-black/10 cursor-pointer">
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={onToggleStar} title="Star" className="p-1 rounded-full hover:bg-black/10 cursor-pointer">
              <Star className={`w-3.5 h-3.5 ${msg.isStarred ? 'text-[#C94E83] fill-current' : ''}`} />
            </button>
            <button type="button" onClick={onTogglePin} title="Pin" className="p-1 rounded-full hover:bg-black/10 cursor-pointer">
              <Pin className="w-3.5 h-3.5" />
            </button>
            {mine && (
              <>
                <button type="button" onClick={onEdit} title="Edit" className="p-1 rounded-full hover:bg-black/10 cursor-pointer">
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  title="Delete"
                  className="p-1 rounded-full hover:bg-[#C93B52]/15 text-[#E54D67] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        )}

        {/* Quick 3D Reaction Bar */}
        {quickBarOpen && (
          <div className="plush-animate-pop mt-1.5 p-1.5 rounded-full plush-panel flex items-center gap-1 shadow-xl">
            {quickEmojis.map((em: PlushEmojiItem) => (
              <button
                key={em.id}
                type="button"
                title={em.label}
                onClick={() => {
                  onReact(em.token);
                  setQuickBarOpen(false);
                }}
                className="p-1.5 rounded-full hover:bg-white/15 plush-btn cursor-pointer"
              >
                <PlushArtwork kind={em.artwork} size={22} />
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setQuickBarOpen(false);
                setFullPickerOpen(true);
              }}
              className="px-2 py-1 rounded-full text-[11px] font-bold plush-mat-satin cursor-pointer"
            >
              +
            </button>
          </div>
        )}

        {fullPickerOpen && (
          <div className="mt-2 w-72 sm:w-80 z-30">
            <PlushEmojiPicker
              onSelectEmoji={(item) => {
                onReact(item.token);
                setFullPickerOpen(false);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
