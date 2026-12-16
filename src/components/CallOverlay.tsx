import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Phone, PhoneOff, Video, VideoOff } from 'lucide-react';
import { formatCallDuration } from '../../packages/shared-utils';
import { usePurla } from '../context/PurlaContext';
import { AvatarView, PlushButton } from './PlushPrimitives';

export function CallOverlay() {
  const {
    activeCall,
    localStream,
    remoteStream,
    acceptIncomingCall,
    rejectIncomingCall,
    endCall,
    toggleCallMute,
    toggleCallCamera,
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
    }
  }, [remoteStream]);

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

  return (
    <div className="fixed inset-0 z-50 bg-[#160A11]/92 backdrop-blur-lg flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-2xl rounded-3xl plush-panel plush-nap text-[#F7E8DC] overflow-hidden shadow-2xl">
        <div className="relative min-h-[360px] flex flex-col items-center justify-center p-8 plush-call-rings">
          {activeCall.callType === 'video' && (
            <>
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="absolute inset-0 w-full h-full object-cover opacity-90"
              />
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="absolute bottom-4 right-4 w-36 h-24 rounded-2xl object-cover border border-[#F7E8DC]/30 shadow-lg bg-black"
              />
            </>
          )}

          <div className="relative z-10 flex flex-col items-center text-center gap-3 plush-cushion px-8 py-6 rounded-3xl">
            <AvatarView src={activeCall.peerAvatar} name={activeCall.peerName} size="xl" />
            <h3 className="font-display font-bold text-2xl">{activeCall.peerName}</h3>
            <p className="text-sm text-[#E3C7D3] font-mono-tabular">
              {activeCall.direction === 'incoming' && activeCall.status === 'ringing'
                ? `Incoming ${activeCall.callType} call...`
                : activeCall.status === 'ringing'
                ? `Calling (${activeCall.callType})...`
                : `Connected · ${formatCallDuration(elapsedSec)}`}
            </p>
          </div>
        </div>

        <div className="p-5 plush-velvet-shell plush-nap border-t border-[#F7E8DC]/10 flex items-center justify-center gap-5">
          {activeCall.direction === 'incoming' && activeCall.status === 'ringing' ? (
            <>
              <button
                onClick={rejectIncomingCall}
                aria-label="Decline call"
                className="w-14 h-14 rounded-full bg-gradient-to-b from-[#E54D67] to-[#B02F44] text-white shadow-[0_6px_16px_rgba(176,47,68,0.5),inset_0_2px_2px_rgba(255,255,255,0.35)] plush-btn flex items-center justify-center cursor-pointer"
              >
                <PhoneOff className="w-6 h-6" />
              </button>
              <button
                onClick={acceptIncomingCall}
                aria-label="Accept call"
                className="w-14 h-14 rounded-full bg-gradient-to-b from-[#3CD070] to-[#238E4C] text-white shadow-[0_6px_16px_rgba(35,142,76,0.5),inset_0_2px_2px_rgba(255,255,255,0.35)] plush-btn flex items-center justify-center cursor-pointer"
              >
                <Phone className="w-6 h-6" />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={toggleCallMute}
                aria-label={activeCall.muted ? 'Unmute microphone' : 'Mute microphone'}
                className={`p-3.5 rounded-full plush-btn cursor-pointer ${
                  activeCall.muted ? 'bg-[#C93B52] text-white' : 'plush-cushion text-[#F7E8DC]'
                }`}
              >
                {activeCall.muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              {activeCall.callType === 'video' && (
                <button
                  onClick={toggleCallCamera}
                  aria-label={activeCall.cameraOff ? 'Turn camera on' : 'Turn camera off'}
                  className={`p-3.5 rounded-full plush-btn cursor-pointer ${
                    activeCall.cameraOff ? 'bg-[#C93B52] text-white' : 'plush-cushion text-[#F7E8DC]'
                  }`}
                >
                  {activeCall.cameraOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                </button>
              )}

              <PlushButton variant="danger" onClick={endCall}>
                <PhoneOff className="w-4 h-4" /> End Call
              </PlushButton>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
