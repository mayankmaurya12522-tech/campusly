import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Volume2,
  VolumeX,
  RefreshCcw,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { formatDuration } from '../utils/validation';

interface CallOverlayProps {
  peerName: string;
  peerAvatar?: string;
  type: 'audio' | 'video';
  onEnd: (durationSec: number) => void;
}

export const CallOverlay: React.FC<CallOverlayProps> = ({
  peerName,
  peerAvatar,
  type,
  onEnd,
}) => {
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(type === 'audio');
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [connectionState, setConnectionState] = useState<string>('Requesting media permissions...');
  const [mediaError, setMediaError] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);

  useEffect(() => {
    let cancelled = false;

    const startMedia = async () => {
      try {
        const pc = new RTCPeerConnection({
          iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
        });
        pcRef.current = pc;

        if (!navigator.mediaDevices?.getUserMedia) {
          setMediaError('WebRTC media devices are unavailable in this browser environment.');
          setConnectionState('Signaling ready (no local camera/mic)');
          return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: type === 'video' ? { facingMode: facing } : false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        await pc.createOffer();
        setConnectionState('Awaiting remote peer via WebRTC signaling');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Camera or microphone permission denied.';
        setMediaError(msg);
        setConnectionState('Permission required for live media');
      }
    };

    void startMedia();

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      pcRef.current?.close();
      pcRef.current = null;
    };
  }, [type, facing]);

  useEffect(() => {
    if (mediaError) return;
    const t = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [mediaError]);

  const toggleMic = () => {
    const next = !micMuted;
    setMicMuted(next);
    streamRef.current?.getAudioTracks().forEach((tr) => {
      tr.enabled = !next;
    });
  };

  const toggleCam = () => {
    const next = !camOff;
    setCamOff(next);
    streamRef.current?.getVideoTracks().forEach((tr) => {
      tr.enabled = !next;
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${type} call with ${peerName}`}
      className="fixed inset-0 z-[70] bg-[#0B0F19] text-white flex flex-col justify-between p-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-white/65 uppercase tracking-wider">
            WebRTC {type === 'video' ? 'Video' : 'Audio'} Call
          </p>
          <p className="text-xs text-white/80 mt-0.5">{connectionState}</p>
        </div>
        <span className="font-mono tabular-nums text-sm text-white/80">
          {formatDuration(elapsed)}
        </span>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center relative my-6">
        {type === 'video' && !camOff && !mediaError ? (
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full max-w-2xl aspect-video rounded-2xl bg-slate-900 object-cover border border-white/10"
          />
        ) : (
          <div className="text-center">
            <Avatar name={peerName} src={peerAvatar} size="xl" className="mx-auto mb-5" />
            <h2 className="text-2xl font-semibold">{peerName}</h2>
            <p className="text-sm text-white/65 mt-1.5 max-w-md">
              {mediaError
                ? `Media notice: ${mediaError}. Grant camera/mic access or configure TURN relay for remote peer connections.`
                : 'Local WebRTC offer initialized. Awaiting the recipient to join the call room.'}
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-3 pb-2">
        <button
          type="button"
          onClick={toggleMic}
          aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            micMuted ? 'bg-rose-600 text-white' : 'bg-white/15 hover:bg-white/25 text-white'
          }`}
        >
          {micMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        {type === 'video' && (
          <>
            <button
              type="button"
              onClick={toggleCam}
              aria-label={camOff ? 'Turn camera on' : 'Turn camera off'}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
                camOff ? 'bg-rose-600 text-white' : 'bg-white/15 hover:bg-white/25 text-white'
              }`}
            >
              {camOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))}
              aria-label="Switch camera"
              className="w-12 h-12 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
            >
              <RefreshCcw className="w-5 h-5" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => setSpeakerMuted((s) => !s)}
          aria-label={speakerMuted ? 'Enable speaker' : 'Mute speaker'}
          className="w-12 h-12 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
        >
          {speakerMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>

        <button
          type="button"
          onClick={() => onEnd(elapsed)}
          aria-label="End call"
          className="w-14 h-12 rounded-full bg-rose-600 hover:bg-rose-700 flex items-center justify-center transition-colors"
        >
          <PhoneOff className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
