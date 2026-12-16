import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  Mic,
  MicOff,
  Phone,
  PhoneMissed,
  PhoneOff,
  RefreshCw,
  SwitchCamera,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatCallDuration } from '../../packages/shared-utils';
import { usePurla } from '../context/PurlaContext';
import { AvatarView, PlushArtwork, PlushButton, PlushIconButton } from './PlushPrimitives';

type CallVisualState =
  | 'outgoing_voice'
  | 'incoming_voice'
  | 'active_voice'
  | 'incoming_video'
  | 'active_video'
  | 'reconnecting'
  | 'missed';

export function CallOverlay() {
  const {
    activeCall,
    localStream,
    remoteStream,
    startCall,
    acceptIncomingCall,
    rejectIncomingCall,
    endCall,
    toggleCallMute,
    toggleCallSpeaker,
    toggleCallCamera,
    flipCallCamera,
    openCallPeerChat,
    dismissMissedCall,
  } = usePurla();

  const [elapsedSec, setElapsedSec] = useState(0);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
      remoteVideoRef.current.muted = Boolean(activeCall?.speakerMuted);
    }
  }, [remoteStream, activeCall?.speakerMuted]);

  useEffect(() => {
    if (!activeCall || activeCall.status !== 'active' || !activeCall.startedAtMs) {
      setElapsedSec(0);
      return;
    }
    const id = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - activeCall.startedAtMs!) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [activeCall]);

  if (!activeCall) return null;

  const callState: CallVisualState =
    activeCall.status === 'missed'
      ? 'missed'
      : activeCall.status === 'reconnecting'
        ? 'reconnecting'
        : activeCall.direction === 'incoming' && activeCall.status === 'ringing'
          ? activeCall.callType === 'video'
            ? 'incoming_video'
            : 'incoming_voice'
          : activeCall.callType === 'video'
            ? 'active_video'
            : activeCall.status === 'active'
              ? 'active_voice'
              : 'outgoing_voice';

  const statusLabel =
    callState === 'missed'
      ? `Missed ${activeCall.callType} call`
      : callState === 'reconnecting'
        ? 'Reconnecting softly...'
        : callState === 'incoming_video'
          ? 'Incoming video call...'
          : callState === 'incoming_voice'
            ? 'Incoming voice call...'
            : callState === 'outgoing_voice'
              ? 'Ringing...'
              : callState === 'active_video'
                ? activeCall.status === 'active'
                  ? `Video live · ${formatCallDuration(elapsedSec)}`
                  : 'Connecting video...'
                : `Connected · ${formatCallDuration(elapsedSec)}`;

  const audioBars = [34, 62, 48, 86, 68, 94, 58, 82, 46, 74, 88, 52];

  return (
    <div
      className="fixed inset-0 z-50 plush-velvet-shell plush-nap text-[#F7E8DC] flex flex-col justify-between overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`Call with ${activeCall.peerName}`}
    >
      {/* Full-viewport remote video canvas when active video */}
      {activeCall.callType === 'video' && callState !== 'missed' && (
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
            callState === 'active_video' ? 'opacity-90' : 'opacity-25 blur-sm'
          }`}
        />
      )}

      {/* Ambient plush radial vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(201,78,131,0.28),rgba(20,5,13,0.86)_72%)]"
      />

      {/* Top Status Bar */}
      <header className="relative z-10 px-5 sm:px-8 pt-6 pb-3 flex items-center justify-between">
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full plush-cushion text-xs font-semibold">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              callState === 'missed'
                ? 'bg-[#E54D67]'
                : callState === 'reconnecting'
                  ? 'bg-[#F0B45A] animate-pulse'
                  : 'bg-[#3CD070]'
            }`}
          />
          <span className="capitalize">
            PURLA {activeCall.callType === 'video' ? 'Video' : 'Voice'} · {callState.replace('_', ' ')}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <PlushButton size="sm" variant="champagne" onClick={openCallPeerChat}>
            <MessageSquare className="w-3.5 h-3.5" /> Message
          </PlushButton>
          {callState === 'missed' && (
            <PlushIconButton size="sm" variant="velvet" onClick={dismissMissedCall} aria-label="Close">
              <X className="w-4 h-4" />
            </PlushIconButton>
          )}
        </div>
      </header>

      {/* Center Plush Composed Focal Region */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className="relative flex items-center justify-center plush-call-rings p-8">
          <div className={`rounded-full ${callState !== 'missed' ? 'plush-breathe' : ''}`}>
            <AvatarView src={activeCall.peerAvatar} name={activeCall.peerName} size="xl" embroidered />
          </div>
          {callState === 'reconnecting' && (
            <div className="absolute -bottom-1 px-3 py-1 rounded-full plush-mat-satin text-xs font-bold inline-flex items-center gap-1.5 shadow-lg">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Reconnecting
            </div>
          )}
          {callState === 'missed' && (
            <div className="absolute -bottom-1 px-3 py-1 rounded-full bg-[#B02F44] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg">
              <PhoneMissed className="w-3.5 h-3.5" /> Missed
            </div>
          )}
        </div>

        <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#FFF4EC] mt-2">
          {activeCall.peerName}
        </h2>
        <p className="text-sm sm:text-base text-[#E3C7D3] font-mono-tabular mt-1.5">{statusLabel}</p>

        {/* Soft Animated Voice Waves */}
        {(callState === 'outgoing_voice' ||
          callState === 'active_voice' ||
          callState === 'incoming_voice' ||
          callState === 'reconnecting') && (
          <div
            className="mt-6 px-5 py-3 rounded-full plush-cushion inline-flex items-end gap-1.5 h-12"
            aria-hidden="true"
          >
            {audioBars.map((h, i) => (
              <span
                key={i}
                className="w-1.5 rounded-full bg-gradient-to-t from-[#DF6698] to-[#FFF2E8] plush-wave-bar"
                style={{
                  height: `${activeCall.muted ? 22 : h}%`,
                  animationDelay: `${i * 75}ms`,
                  opacity: activeCall.muted ? 0.35 : 0.95,
                }}
              />
            ))}
          </div>
        )}

        {/* Decorative floating plush hearts during incoming call */}
        {(callState === 'incoming_voice' || callState === 'incoming_video') && (
          <div className="mt-4 flex items-center gap-6 opacity-90">
            <PlushArtwork kind="heart_raspberry" size={26} />
            <PlushArtwork kind="heart_sparkle" size={26} />
          </div>
        )}

        {/* Local Picture-in-Picture Plush Frame */}
        {activeCall.callType === 'video' && localStream && !activeCall.cameraOff && callState !== 'missed' && (
          <div className="mt-5 sm:mt-0 sm:absolute sm:bottom-6 sm:right-8 w-36 h-28 rounded-3xl overflow-hidden plush-mat-embroidery p-1 shadow-2xl">
            <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover rounded-[20px] bg-black" />
          </div>
        )}
      </main>

      {/* Bottom Plush Control Dock */}
      <footer className="relative z-10 px-4 sm:px-8 pb-8 pt-4 flex justify-center">
        {callState === 'incoming_voice' || callState === 'incoming_video' ? (
          <div className="plush-panel rounded-[32px] px-7 py-5 flex items-center gap-8 shadow-2xl">
            <div className="flex flex-col items-center gap-1.5">
              <button
                onClick={rejectIncomingCall}
                aria-label="Decline call"
                className="w-16 h-16 rounded-full bg-gradient-to-b from-[#E54D67] to-[#982336] text-white border border-white/30 shadow-[0_8px_22px_rgba(176,47,68,0.6),inset_0_2px_2px_rgba(255,255,255,0.45)] plush-btn flex items-center justify-center cursor-pointer"
              >
                <PhoneOff className="w-7 h-7" />
              </button>
              <span className="text-xs font-semibold text-[#E3C7D3]">Decline</span>
            </div>

            <div className="flex flex-col items-center gap-1.5">
              <button
                onClick={openCallPeerChat}
                aria-label="Reply with message"
                className="w-13 h-13 rounded-full plush-cushion text-[#F7E8DC] plush-btn flex items-center justify-center cursor-pointer"
              >
                <MessageSquare className="w-5 h-5" />
              </button>
              <span className="text-xs font-semibold text-[#E3C7D3]">Message</span>
            </div>

            <div className="flex flex-col items-center gap-1.5">
              <button
                onClick={acceptIncomingCall}
                aria-label="Accept call"
                className="w-16 h-16 rounded-full bg-gradient-to-b from-[#45DA7B] to-[#1F8847] text-white border border-white/30 shadow-[0_8px_22px_rgba(35,142,76,0.6),inset_0_2px_2px_rgba(255,255,255,0.45)] plush-btn flex items-center justify-center cursor-pointer"
              >
                {callState === 'incoming_video' ? <Video className="w-7 h-7" /> : <Phone className="w-7 h-7" />}
              </button>
              <span className="text-xs font-semibold text-[#E3C7D3]">Accept</span>
            </div>
          </div>
        ) : callState === 'missed' ? (
          <div className="plush-panel rounded-[32px] px-6 py-4 flex flex-wrap items-center justify-center gap-3 shadow-2xl">
            <PlushButton
              variant="primary"
              size="lg"
              onClick={() =>
                startCall(
                  { id: activeCall.peerId, displayName: activeCall.peerName, avatarUrl: activeCall.peerAvatar },
                  activeCall.callType
                )
              }
            >
              <Phone className="w-4 h-4" /> Call Back
            </PlushButton>
            <PlushButton variant="champagne" size="lg" onClick={openCallPeerChat}>
              <MessageSquare className="w-4 h-4" /> Send Message
            </PlushButton>
            <PlushButton variant="velvet" size="lg" onClick={dismissMissedCall}>
              Dismiss
            </PlushButton>
          </div>
        ) : (
          <div className="plush-panel rounded-[32px] px-5 sm:px-7 py-4 flex flex-wrap items-center justify-center gap-4 shadow-2xl">
            <div className="flex flex-col items-center gap-1">
              <PlushIconButton
                size="lg"
                variant={activeCall.muted ? 'danger' : 'velvet'}
                onClick={toggleCallMute}
                aria-label={activeCall.muted ? 'Unmute microphone' : 'Mute microphone'}
              >
                {activeCall.muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </PlushIconButton>
              <span className="text-[11px] font-medium text-[#E3C7D3]">{activeCall.muted ? 'Unmute' : 'Mute'}</span>
            </div>

            <div className="flex flex-col items-center gap-1">
              <PlushIconButton
                size="lg"
                variant={activeCall.speakerMuted ? 'danger' : 'velvet'}
                onClick={toggleCallSpeaker}
                aria-label={activeCall.speakerMuted ? 'Turn speaker on' : 'Mute speaker'}
              >
                {activeCall.speakerMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </PlushIconButton>
              <span className="text-[11px] font-medium text-[#E3C7D3]">Speaker</span>
            </div>

            {activeCall.callType === 'video' && (
              <>
                <div className="flex flex-col items-center gap-1">
                  <PlushIconButton
                    size="lg"
                    variant={activeCall.cameraOff ? 'danger' : 'velvet'}
                    onClick={toggleCallCamera}
                    aria-label={activeCall.cameraOff ? 'Turn camera on' : 'Turn camera off'}
                  >
                    {activeCall.cameraOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                  </PlushIconButton>
                  <span className="text-[11px] font-medium text-[#E3C7D3]">Camera</span>
                </div>

                <div className="flex flex-col items-center gap-1">
                  <PlushIconButton size="lg" variant="velvet" onClick={flipCallCamera} aria-label="Flip camera">
                    <SwitchCamera className="w-5 h-5" />
                  </PlushIconButton>
                  <span className="text-[11px] font-medium text-[#E3C7D3]">Flip</span>
                </div>
              </>
            )}

            <div className="flex flex-col items-center gap-1">
              <PlushIconButton size="lg" variant="champagne" onClick={openCallPeerChat} aria-label="Open chat">
                <MessageSquare className="w-5 h-5" />
              </PlushIconButton>
              <span className="text-[11px] font-medium text-[#E3C7D3]">Message</span>
            </div>

            <div className="flex flex-col items-center gap-1">
              <PlushButton variant="danger" size="lg" onClick={endCall} className="rounded-full px-6">
                <PhoneOff className="w-5 h-5" /> End Call
              </PlushButton>
              <span className="text-[11px] font-medium text-[#E3C7D3]">Hang up</span>
            </div>
          </div>
        )}
      </footer>
    </div>
  );
}
