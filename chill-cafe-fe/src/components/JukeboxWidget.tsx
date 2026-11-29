import React, { useEffect, useId, useRef, useState } from 'react';
import type { JukeboxSong } from '../types';

interface YTPlayerInstance {
  loadVideoById: (videoId: string) => void;
  playVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    elementId: string,
    options: {
      videoId: string;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
      };
    },
  ) => YTPlayerInstance;
  PlayerState?: {
    ENDED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const DEFAULT_CAFE_SONG: JukeboxSong = {
  id: 'default-lofi-cafe',
  videoId: 'lTRiuFIWV54',
  title: '1 A.M Study Session — Nhạc Lofi mặc định của quán',
  youtubeUrl: 'https://www.youtube.com/watch?v=lTRiuFIWV54',
  orderedBy: 'Chill Cafe',
  isDefault: true,
};

const INITIAL_MOCK_QUEUE: JukeboxSong[] = [
  {
    id: 'mock-song-1',
    videoId: '5qap5aO4i9A',
    title: 'Lofi Hip Hop Radio — Beats to Relax/Study',
    youtubeUrl: 'https://www.youtube.com/watch?v=5qap5aO4i9A',
    orderedBy: 'Minh Anh',
  },
  {
    id: 'mock-song-2',
    videoId: 'DWcJFNfaw9c',
    title: 'Cozy Rainy Night Coffee Shop Ambience',
    youtubeUrl: 'https://youtu.be/DWcJFNfaw9c',
    orderedBy: 'Quốc Bảo',
  },
];

function extractYouTubeVideoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(normalized);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live')) {
        return /^[a-zA-Z0-9_-]{11}$/.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

interface JukeboxWidgetProps {
  currentUserName: string;
}

export default function JukeboxWidget({ currentUserName }: JukeboxWidgetProps) {
  const [queue, setQueue] = useState<JukeboxSong[]>(INITIAL_MOCK_QUEUE);
  const [youtubeInput, setYoutubeInput] = useState('');
  const [orderError, setOrderError] = useState<string | null>(null);
  const [volume, setVolume] = useState(45);
  const [isMuted, setIsMuted] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isPlayerReady, setIsPlayerReady] = useState(false);

  const playerContainerId = useId().replace(/:/g, '_');
  const bodyId = useId();
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const loadedVideoIdRef = useRef<string | null>(null);

  const currentSong: JukeboxSong = queue.length > 0 ? queue[0] : DEFAULT_CAFE_SONG;
  const upcomingQueue: JukeboxSong[] = queue.length > 1 ? queue.slice(1) : [];

  const currentSongRef = useRef<JukeboxSong>(currentSong);

  /**
   * [API / WEBSOCKET HOOK - ORDER NHẠC]
   * Sau này thay phần mock state bên dưới bằng:
   * - REST API: POST http://localhost:8080/api/jukebox/order với { youtubeUrl, videoId }
   * - Hoặc WebSocket STOMP: stompClient.publish({ destination: '/app/jukebox.order', body: ... })
   */
  const handleOrderSong = (youtubeUrl: string) => {
    const videoId = extractYouTubeVideoId(youtubeUrl);
    if (!videoId) {
      setOrderError('Link YouTube không hợp lệ (hỗ trợ youtube.com/watch?v=... hoặc youtu.be/...).');
      return;
    }

    setOrderError(null);
    const newSong: JukeboxSong = {
      id: `song-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      videoId,
      title: `YouTube Track (${videoId})`,
      youtubeUrl: youtubeUrl.trim(),
      orderedBy: currentUserName,
    };

    setQueue((prev) => [...prev, newSong]);
    setYoutubeInput('');
  };

  /**
   * [API / WEBSOCKET HOOK - CHUYỂN BÀI KHI PHÁT XONG]
   * Sau này thay phần mock state bên dưới bằng:
   * - REST API: POST http://localhost:8080/api/jukebox/next hoặc DELETE /api/jukebox/{currentSongId}
   * - Hoặc WebSocket STOMP: stompClient.publish({ destination: '/app/jukebox.ended', body: ... })
   */
  const handleSongEnded = (currentSongId: string) => {
    if (currentSongId === DEFAULT_CAFE_SONG.id) {
      if (playerRef.current) {
        playerRef.current.seekTo(0, true);
        playerRef.current.playVideo();
      }
      return;
    }

    setQueue((prev) => prev.filter((song, index) => !(index === 0 && song.id === currentSongId)));
  };

  const handleSongEndedRef = useRef(handleSongEnded);

  useEffect(() => {
    currentSongRef.current = currentSong;
    handleSongEndedRef.current = handleSongEnded;
  });

  // Khởi tạo YouTube IFrame API
  useEffect(() => {
    let isUnmounted = false;

    const createPlayer = () => {
      if (isUnmounted || !window.YT?.Player || playerRef.current) return;

      const initialVideoId = currentSongRef.current.videoId;
      loadedVideoIdRef.current = initialVideoId;

      playerRef.current = new window.YT.Player(playerContainerId, {
        videoId: initialVideoId,
        playerVars: {
          autoplay: 0,
          controls: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
        },
        events: {
          onReady: () => {
            if (isUnmounted) return;
            setIsPlayerReady(true);
          },
          onStateChange: (event) => {
            const endedCode = window.YT?.PlayerState?.ENDED ?? 0;
            if (event.data === endedCode) {
              handleSongEndedRef.current(currentSongRef.current.id);
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      createPlayer();
    } else {
      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src="https://www.youtube.com/iframe_api"]',
      );
      if (!existingScript) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        document.body.appendChild(script);
      }

      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevReady) prevReady();
        createPlayer();
      };
    }

    return () => {
      isUnmounted = true;
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
    };
  }, [playerContainerId]);

  // Tự động phát bài mới khi currentSong.videoId thay đổi
  useEffect(() => {
    if (!isPlayerReady || !playerRef.current) return;
    if (loadedVideoIdRef.current === currentSong.videoId) return;

    loadedVideoIdRef.current = currentSong.videoId;
    playerRef.current.loadVideoById(currentSong.videoId);
  }, [currentSong.videoId, isPlayerReady]);

  // Đồng bộ âm lượng & mute cá nhân
  useEffect(() => {
    if (!isPlayerReady || !playerRef.current) return;
    playerRef.current.setVolume(volume);
    if (isMuted || volume === 0) {
      playerRef.current.mute();
    } else {
      playerRef.current.unMute();
    }
  }, [volume, isMuted, isPlayerReady]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    handleOrderSong(youtubeInput);
  };

  return (
    <aside
      aria-label="Quầy Order Nhạc YouTube Jukebox"
      className="lg:fixed lg:bottom-4 lg:left-4 lg:z-50 w-full lg:w-84 rounded-2xl border border-amber-900/50 bg-[#211712]/92 backdrop-blur-md shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-amber-900/40 bg-[#1a110d]/85">
        <div className="flex items-center gap-2 min-w-0">
          <span aria-hidden="true">📻</span>
          <h2 className="text-sm font-bold text-amber-200 truncate">Quầy Order Nhạc</h2>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 font-medium shrink-0">
            {queue.length} trong hàng chờ
          </span>
        </div>
        <button
          type="button"
          aria-expanded={!isCollapsed}
          aria-controls={bodyId}
          onClick={() => setIsCollapsed((v) => !v)}
          className="text-xs text-stone-400 hover:text-amber-200 px-2 py-1 rounded-md cursor-pointer shrink-0"
        >
          {isCollapsed ? 'Mở' : 'Thu gọn'}
        </button>
      </div>

      {/* Body (giữ player trong DOM khi thu gọn bằng hidden để không mất nhạc đang phát) */}
      <div id={bodyId} className={isCollapsed ? 'hidden' : 'p-3.5 space-y-3'}>
        {/* Form Order Nhạc */}
        <form onSubmit={handleSubmit} className="space-y-1.5">
          <label htmlFor="jukebox-youtube-url" className="sr-only">
            Link nhạc YouTube
          </label>
          <div className="flex gap-2">
            <input
              id="jukebox-youtube-url"
              type="text"
              value={youtubeInput}
              onChange={(e) => {
                setYoutubeInput(e.target.value);
                if (orderError) setOrderError(null);
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
              }}
              placeholder="Dán link YouTube hoặc youtu.be/..."
              className="flex-1 min-w-0 rounded-xl border border-amber-900/60 bg-[#140e0b] px-3 py-2 text-xs text-amber-50 placeholder:text-stone-500 focus-visible:outline-2 focus-visible:outline-amber-400"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs transition cursor-pointer shrink-0"
            >
              Order nhạc
            </button>
          </div>
          {orderError && (
            <p role="alert" className="text-[11px] text-rose-300">
              {orderError}
            </p>
          )}
        </form>

        {/* Trình phát YouTube IFrame + Bài đang phát */}
        <div className="rounded-xl bg-[#140e0b] border border-amber-900/50 p-2.5 space-y-2.5">
          <div className="w-full h-28 rounded-lg overflow-hidden bg-black">
            <div id={playerContainerId} className="w-full h-full" />
          </div>

          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                  {currentSong.isDefault ? 'Nhạc mặc định quán' : 'Đang phát'}
                </span>
              </div>
              <p className="text-xs font-bold text-amber-50 truncate mt-0.5" title={currentSong.title}>
                {currentSong.title}
              </p>
              <p className="text-[10px] text-stone-400 truncate">
                Order bởi: <span className="text-amber-200/90">{currentSong.orderedBy}</span> • ID:{' '}
                <code>{currentSong.videoId}</code>
              </p>
            </div>

            {!currentSong.isDefault && (
              <button
                type="button"
                onClick={() => handleSongEnded(currentSong.id)}
                title="Giả lập sự kiện onEnd để chuyển bài kế tiếp"
                className="px-2 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-[10px] text-stone-200 font-medium cursor-pointer shrink-0"
              >
                Qua bài →
              </button>
            )}
          </div>

          {/* Âm lượng & Nút Bật/Tắt tiếng cá nhân */}
          <div className="flex items-center gap-2 pt-1 border-t border-amber-950/80">
            <button
              type="button"
              aria-pressed={isMuted}
              onClick={() => setIsMuted((prev) => !prev)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer shrink-0 ${
                isMuted
                  ? 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
                  : 'bg-stone-800 hover:bg-stone-700 text-amber-100'
              }`}
            >
              {isMuted ? '🔇 Đang tắt' : '🔊 Bật tiếng'}
            </button>
            <label htmlFor="jukebox-volume" className="sr-only">
              Âm lượng nhạc YouTube
            </label>
            <input
              id="jukebox-volume"
              type="range"
              min={0}
              max={100}
              step={5}
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                const nextVol = Number(e.target.value);
                setVolume(nextVol);
                if (nextVol > 0 && isMuted) setIsMuted(false);
              }}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <span className="text-[10px] text-stone-400 tabular-nums w-7 text-right shrink-0">
              {isMuted ? 0 : volume}%
            </span>
          </div>
        </div>

        {/* Hàng chờ tiếp theo (FIFO) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-stone-400">
            <span className="font-semibold text-amber-200/80">Hàng chờ tiếp theo (FIFO)</span>
            <span>{upcomingQueue.length} bài</span>
          </div>

          <ul className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
            {upcomingQueue.length === 0 ? (
              <li className="text-[11px] text-stone-500 text-center py-2.5 rounded-xl bg-[#160f0c]/60 border border-amber-950/60">
                Hàng chờ trống — hết bài sẽ phát nhạc Lofi mặc định.
              </li>
            ) : (
              upcomingQueue.map((song, idx) => (
                <li
                  key={song.id}
                  className="flex items-center gap-2.5 rounded-xl bg-[#160f0c]/80 border border-amber-950/70 px-2.5 py-1.5"
                >
                  <span className="text-[10px] font-bold text-amber-400 tabular-nums w-4 shrink-0">
                    #{idx + 1}
                  </span>
                  <img
                    src={`https://i.ytimg.com/vi/${song.videoId}/default.jpg`}
                    alt=""
                    className="w-9 h-7 rounded object-cover shrink-0 bg-stone-900"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-medium text-amber-100 truncate">
                      {song.title}
                    </div>
                    <div className="text-[10px] text-stone-400 truncate">
                      Order: {song.orderedBy}
                    </div>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </aside>
  );
}
