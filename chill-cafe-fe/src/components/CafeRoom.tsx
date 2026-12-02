import React, { useEffect, useId, useState } from 'react';
import {
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
  createStudySession,
  createTodo,
  deleteTodo,
  extractApiErrorMessage,
  getCafeMusicState,
  getCafeSeats,
  getSessionStats,
  getTodos,
  updateTodo,
} from '../api/cafeApi';
import {
  connectCafeSocket,
  disconnectCafeSocket,
  sendSelectSeat,
  sendUpdateStatus,
} from '../services/socket';
import type { CafeMusicState, SeatOccupant, SeatStatus, SessionStats, TodoItem, UserProfile } from '../types';
import JukeboxWidget from './JukeboxWidget';
const SHEET_PATH = '/assets/CozyCafe-SpriteSheet.png';
const SHEET_W = 608;
const SHEET_H = 432;

// Virtual pixel-art room dimensions (exact 16:9 ratio)
const ROOM_W = 320;
const ROOM_H = 180;
const POMODORO_SECONDS = 25 * 60;

export interface SpriteRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CafeSeat {
  id: string;
  label: string;
  tableId: string;
  /** Center X of the seat in percentage (0-100) */
  left: number;
  /** Center Y of the seat in percentage (0-100) */
  top: number;
  facing: 'left' | 'right';
}

export interface AssetCatalogItem {
  file: string;
  actualFormat: string;
  dimensions: string;
  note: string;
}

export const ASSET_CATALOG: Record<
  'floors' | 'tables' | 'chairs' | 'decorAndSheet' | 'avatars',
  AssetCatalogItem[]
> = {
  floors: [
    {
      file: '/assets/san.png',
      actualFormat: 'PSD (8BPS) - cần export sang PNG thật để trình duyệt hiển thị',
      dimensions: '32x96',
      note: 'Tile sàn gỗ quán cafe (đã có bản PNG sạch trong CozyCafe-SpriteSheet.png)',
    },
  ],
  tables: [
    {
      file: '/assets/ban_1.png',
      actualFormat: 'PSD (8BPS)',
      dimensions: '17x30',
      note: 'Bàn tròn/vuông gỗ đậm (đã dùng sprite tương ứng trong SpriteSheet)',
    },
    {
      file: '/assets/ban_2.png',
      actualFormat: 'PSD (8BPS)',
      dimensions: '15x18',
      note: 'Bàn nhỏ bistro (đã dùng sprite tương ứng trong SpriteSheet)',
    },
    {
      file: '/assets/ban_order.png',
      actualFormat: 'PSD (8BPS)',
      dimensions: '40x27',
      note: 'Quầy order / thu ngân',
    },
    {
      file: '/assets/ban_sachpsd',
      actualFormat: 'PSD (8BPS) - thiếu đuôi .psd/.png',
      dimensions: '40x31',
      note: 'Bàn/kệ sách góc đọc sách',
    },
  ],
  chairs: [
    {
      file: '/assets/ghe_1.png',
      actualFormat: 'PSD (8BPS)',
      dimensions: '14x23',
      note: 'Ghế gỗ tựa lưng (hướng trái/phải)',
    },
    {
      file: '/assets/ghe_2.png',
      actualFormat: 'PSD (8BPS)',
      dimensions: '17x30',
      note: 'Ghế sofa đơn / armchair',
    },
    {
      file: '/assets/ghe_3.png',
      actualFormat: 'PSD (8BPS)',
      dimensions: '14x20',
      note: 'Ghế gỗ nhìn chính diện',
    },
    {
      file: '/assets/ghe_4.png',
      actualFormat: 'PSD (8BPS)',
      dimensions: '14x20',
      note: 'Ghế gỗ nhìn từ sau',
    },
  ],
  decorAndSheet: [
    {
      file: '/assets/CozyCafe-SpriteSheet.png',
      actualFormat: 'PNG (trong suốt chuẩn)',
      dimensions: '608x432',
      note: 'SpriteSheet đầy đủ: tường, sàn, bàn, ghế, tủ bánh, máy pha cà phê, cây xanh, bảng menu, tranh treo tường, mèo',
    },
    {
      file: '/assets/CozyCafe-SpriteSheet.aseprite',
      actualFormat: 'Aseprite Source',
      dimensions: '-',
      note: 'File nguồn Aseprite gốc',
    },
  ],
  avatars: [
    {
      file: 'CozyCafe-SpriteSheet.png (x:96, y:374, 16x26)',
      actualFormat: 'PNG (trích từ SpriteSheet)',
      dimensions: '16x26',
      note: 'Chưa có file avatar rời trong public/assets/. Dùng nhân vật barista có sẵn trong SpriteSheet làm mẫu test.',
    },
  ],
};

const SPRITES = {
  wallSage: { x: 240, y: 16, w: 32, h: 48 },
  floorWood: { x: 288, y: 16, w: 32, h: 96 },
  door: { x: 247, y: 169, w: 20, h: 39 },
  welcomeMat: { x: 1, y: 242, w: 35, h: 14 },
  windowA: { x: 276, y: 165, w: 23, h: 22 },
  windowB: { x: 308, y: 165, w: 23, h: 22 },
  painting: { x: 5, y: 224, w: 22, h: 16 },
  worldMap: { x: 37, y: 225, w: 22, h: 16 },
  wallClock: { x: 83, y: 242, w: 11, h: 20 },
  menuVine: { x: 269, y: 225, w: 55, h: 32 },
  aFrameSign: { x: 326, y: 233, w: 21, h: 20 },
  hangingPlantA: { x: 392, y: 234, w: 17, h: 18 },
  hangingPlantB: { x: 426, y: 233, w: 17, h: 19 },
  tallPalm: { x: 402, y: 188, w: 27, h: 36 },
  mediumFern: { x: 356, y: 169, w: 23, h: 23 },
  beanSacks: { x: 7, y: 357, w: 32, h: 22 },
  bookshelfTall: { x: 165, y: 69, w: 25, h: 43 },
  bookTable: { x: 100, y: 240, w: 40, h: 32 },
  orderCounter: { x: 148, y: 244, w: 40, h: 28 },
  pastryCase: { x: 160, y: 274, w: 64, h: 30 },
  espressoMachine: { x: 102, y: 275, w: 22, h: 24 },
  tableRound: { x: 98, y: 161, w: 28, h: 31 },
  tableSquare: { x: 131, y: 163, w: 27, h: 29 },
  tableWide: { x: 160, y: 164, w: 32, h: 28 },
  tableSmallRound: { x: 196, y: 166, w: 24, h: 26 },
  chairRight: { x: 1, y: 102, w: 14, h: 23 },
  chairLeft: { x: 17, y: 102, w: 14, h: 23 },
  armchairRight: { x: 96, y: 17, w: 17, h: 30 },
  coffeeCup: { x: 20, y: 302, w: 10, h: 9 },
  cakeSlice: { x: 19, y: 290, w: 12, h: 9 },
  cat: { x: 71, y: 379, w: 17, h: 11 },
  avatarBarista: { x: 96, y: 374, w: 16, h: 26 },
} satisfies Record<string, SpriteRect>;

const pctX = (px: number) => Number(((px / ROOM_W) * 100).toFixed(2));
const pctY = (px: number) => Number(((px / ROOM_H) * 100).toFixed(2));

interface TableSetConfig {
  id: string;
  tableSprite: SpriteRect;
  tableX: number;
  tableY: number;
  chairType: 'wood' | 'armchair';
  leftChairX: number;
  leftChairY: number;
  rightChairX: number;
  rightChairY: number;
  hasCup?: boolean;
  hasCake?: boolean;
}

const TABLE_SETS: TableSetConfig[] = [
  {
    id: 'table-1',
    tableSprite: SPRITES.tableRound,
    tableX: 34,
    tableY: 92,
    chairType: 'armchair',
    leftChairX: 18,
    leftChairY: 92,
    rightChairX: 61,
    rightChairY: 92,
    hasCup: true,
  },
  {
    id: 'table-2',
    tableSprite: SPRITES.tableSquare,
    tableX: 114,
    tableY: 84,
    chairType: 'wood',
    leftChairX: 101,
    leftChairY: 86,
    rightChairX: 140,
    rightChairY: 86,
    hasCake: true,
  },
  {
    id: 'table-3',
    tableSprite: SPRITES.tableWide,
    tableX: 186,
    tableY: 92,
    chairType: 'wood',
    leftChairX: 173,
    leftChairY: 94,
    rightChairX: 217,
    rightChairY: 94,
    hasCup: true,
    hasCake: true,
  },
  {
    id: 'table-4',
    tableSprite: SPRITES.tableSmallRound,
    tableX: 264,
    tableY: 96,
    chairType: 'wood',
    leftChairX: 251,
    leftChairY: 97,
    rightChairX: 287,
    rightChairY: 97,
    hasCup: true,
  },
  {
    id: 'table-5',
    tableSprite: SPRITES.tableSmallRound,
    tableX: 42,
    tableY: 138,
    chairType: 'wood',
    leftChairX: 29,
    leftChairY: 139,
    rightChairX: 65,
    rightChairY: 139,
  },
  {
    id: 'table-6',
    tableSprite: SPRITES.tableRound,
    tableX: 130,
    tableY: 134,
    chairType: 'wood',
    leftChairX: 117,
    leftChairY: 137,
    rightChairX: 157,
    rightChairY: 137,
    hasCup: true,
  },
  {
    id: 'table-7',
    tableSprite: SPRITES.tableSquare,
    tableX: 224,
    tableY: 136,
    chairType: 'wood',
    leftChairX: 211,
    leftChairY: 138,
    rightChairX: 250,
    rightChairY: 138,
    hasCake: true,
  },
];

export const CAFE_SEATS: CafeSeat[] = TABLE_SETS.flatMap((set, index) => {
  const chairRect =
    set.chairType === 'armchair' ? SPRITES.armchairRight : SPRITES.chairRight;

  return [
    {
      id: `seat-${index * 2 + 1}`,
      label: `Bàn ${index + 1} - Trái`,
      tableId: set.id,
      left: pctX(set.leftChairX + chairRect.w / 2),
      top: pctY(set.leftChairY + chairRect.h / 2),
      facing: 'right' as const,
    },
    {
      id: `seat-${index * 2 + 2}`,
      label: `Bàn ${index + 1} - Phải`,
      tableId: set.id,
      left: pctX(set.rightChairX + chairRect.w / 2),
      top: pctY(set.rightChairY + chairRect.h / 2),
      facing: 'left' as const,
    },
  ];
});

interface PixelSpriteProps {
  sprite: SpriteRect;
  x: number;
  y: number;
  zClass?: string;
  flipX?: boolean;
  className?: string;
  title?: string;
}

function PixelSprite({
  sprite,
  x,
  y,
  zClass = 'z-10',
  flipX = false,
  className = '',
  title,
}: PixelSpriteProps) {
  const bgPosX =
    SHEET_W === sprite.w ? 0 : (sprite.x / (SHEET_W - sprite.w)) * 100;
  const bgPosY =
    SHEET_H === sprite.h ? 0 : (sprite.y / (SHEET_H - sprite.h)) * 100;

  return (
    <div
      title={title}
      className={`absolute pointer-events-none select-none ${zClass} ${className}`}
      style={{
        left: `${pctX(x)}%`,
        top: `${pctY(y)}%`,
        width: `${pctX(sprite.w)}%`,
        height: `${pctY(sprite.h)}%`,
        backgroundImage: `url('${SHEET_PATH}')`,
        backgroundSize: `${(SHEET_W / sprite.w) * 100}% ${(SHEET_H / sprite.h) * 100}%`,
        backgroundPosition: `${bgPosX}% ${bgPosY}%`,
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated',
        transform: flipX ? 'scaleX(-1)' : undefined,
      }}
    />
  );
}

interface SeatedUser {
  userId: number;
  username: string;
  displayName: string;
  avatarId: string;
  status?: SeatStatus;
}

function mapSeatsFromServer(serverSeats: Record<string, SeatOccupant>): Record<string, SeatedUser> {
  const mapped: Record<string, SeatedUser> = {};
  for (const [key, occupant] of Object.entries(serverSeats)) {
    const seatKey = key.startsWith('seat-') ? key : `seat-${key}`;
    mapped[seatKey] = {
      userId: occupant.userId,
      username: occupant.username,
      displayName: occupant.displayName,
      avatarId: occupant.avatarId,
      status: occupant.status,
    };
  }
  return mapped;
}

const EMPTY_STATS: SessionStats = {
  todayMinutes: 0,
  totalMinutes: 0,
  totalSessions: 0,
};

interface CafeRoomProps {
  currentUser?: UserProfile;
  onLogout?: () => void;
}

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface StoredPomodoroState {
  isRunning: boolean;
  endTime?: number;
  secondsLeft?: number;
}

function getPomodoroStorageKey(username: string): string {
  return `chill_cafe_pomodoro_${username}`;
}

function loadPomodoroState(storageKey: string): { secondsLeft: number; isRunning: boolean } {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) {
      return { secondsLeft: POMODORO_SECONDS, isRunning: false };
    }
    const parsed = JSON.parse(raw) as StoredPomodoroState;
    if (parsed.isRunning && typeof parsed.endTime === 'number') {
      if (parsed.endTime > Date.now()) {
        const remaining = Math.ceil((parsed.endTime - Date.now()) / 1000);
        return {
          secondsLeft: Math.min(POMODORO_SECONDS, Math.max(1, remaining)),
          isRunning: true,
        };
      }
      localStorage.removeItem(storageKey);
      return { secondsLeft: POMODORO_SECONDS, isRunning: false };
    }
    if (!parsed.isRunning && typeof parsed.secondsLeft === 'number' && parsed.secondsLeft > 0) {
      return {
        secondsLeft: Math.min(POMODORO_SECONDS, parsed.secondsLeft),
        isRunning: false,
      };
    }
  } catch {
    localStorage.removeItem(storageKey);
  }
  return { secondsLeft: POMODORO_SECONDS, isRunning: false };
}

export default function CafeRoom({
  currentUser = {
    id: 1,
    username: 'lofi_guest',
    displayName: 'Khách Quen',
    avatarId: 'avatar_1',
    token: 'mock-token',
  },
  onLogout,
}: CafeRoomProps) {
  // --- Cafe Seat & Music State ---
  const [occupiedSeats, setOccupiedSeats] = useState<Record<string, SeatedUser>>({});
  const [showMarkers, setShowMarkers] = useState(false);
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const [musicState, setMusicState] = useState<CafeMusicState>({ currentSong: null, queue: [] });
  const [musicError, setMusicError] = useState<string | null>(null);

  // --- Widget 1 (Top-Left): To-do List State ---
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [newTaskName, setNewTaskName] = useState('');
  const [todoError, setTodoError] = useState<string | null>(null);
  const [todoCollapsed, setTodoCollapsed] = useState(false);
  const todoListId = useId();

  // --- Widget 2 (Top-Right): Pomodoro & Stats State ---
  const pomoStorageKey = getPomodoroStorageKey(currentUser.username);
  const [initialPomo] = useState(() => loadPomodoroState(pomoStorageKey));
  const [secondsLeft, setSecondsLeft] = useState(initialPomo.secondsLeft);
  const [isRunning, setIsRunning] = useState(initialPomo.isRunning);
  const isRunningRef = React.useRef(isRunning);
  isRunningRef.current = isRunning;
  const [stats, setStats] = useState<SessionStats>(EMPTY_STATS);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const [pomoCollapsed, setPomoCollapsed] = useState(false);
  const pomoBodyId = useId();

  // Tải danh sách ghế, nhạc ban đầu và kết nối WebSocket real-time
  useEffect(() => {
    let active = true;

    getCafeSeats()
      .then((data) => {
        if (active) {
          setOccupiedSeats(mapSeatsFromServer(data));
        }
      })
      .catch(() => {
        // Bỏ qua nếu backend chưa sẵn sàng
      });

    getCafeMusicState()
      .then((data) => {
        if (active) {
          setMusicState(data);
        }
      })
      .catch(() => {
        // Bỏ qua nếu backend chưa sẵn sàng
      });

    const token = currentUser.token || localStorage.getItem(TOKEN_STORAGE_KEY) || '';
    if (token && token !== 'mock-token') {
      connectCafeSocket(
        token,
        (serverSeats) => {
          if (active) {
            setOccupiedSeats(mapSeatsFromServer(serverSeats));
          }
        },
        (connected) => {
          if (active) {
            setIsSocketConnected(connected);
            if (connected && isRunningRef.current) {
              sendUpdateStatus('FOCUSING');
            }
          }
        },
        (nextMusicState) => {
          if (active) {
            setMusicState(nextMusicState);
          }
        },
        (errMsg) => {
          if (active) {
            setMusicError(errMsg);
          }
        },
      );
    }

    return () => {
      active = false;
      disconnectCafeSocket();
      setIsSocketConnected(false);
    };
  }, [currentUser.token]);

  // Tải danh sách To-do từ Backend khi mới mở trang
  useEffect(() => {
    let active = true;
    getTodos()
      .then((data) => {
        if (active) {
          setTodos(data);
          setTodoError(null);
        }
      })
      .catch((error) => {
        if (active) {
          setTodoError(extractApiErrorMessage(error, 'Không tải được danh sách công việc.'));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  // Tải thống kê phút học từ Backend khi mới mở trang
  useEffect(() => {
    let active = true;
    getSessionStats()
      .then((data) => {
        if (active) {
          setStats(data);
        }
      })
      .catch((error) => {
        if (active) {
          setSessionNotice(extractApiErrorMessage(error, 'Không tải được thống kê học tập.'));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  // Gọi POST /api/sessions khi đồng hồ về 00:00
  const handleCompleteSession = async () => {
    localStorage.removeItem(pomoStorageKey);
    sendUpdateStatus('BREAK');
    try {
      await createStudySession(25);
      const updatedStats = await getSessionStats();
      setStats(updatedStats);
      setSessionNotice('Tuyệt vời! Đã lưu +25 phút tập trung.');
    } catch (error) {
      setSessionNotice(
        extractApiErrorMessage(error, 'Không thể lưu phiên học lên máy chủ.'),
      );
    }
  };

  // Pomodoro countdown effect
  useEffect(() => {
    if (!isRunning) return;

    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerId);
          setIsRunning(false);
          void handleCompleteSession();
          return POMODORO_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [isRunning]);

  // --- Seat Handlers ---
  const toggleSeat = (seatId: string) => {
    const occupantAtTarget = occupiedSeats[seatId];
    // Nếu ghế đã có người khác ngồi thì không cho ngồi đè
    if (occupantAtTarget && occupantAtTarget.userId !== currentUser.id) {
      return;
    }

    const numericSeatId = Number(seatId.replace('seat-', ''));
    if (sendSelectSeat(numericSeatId)) {
      return;
    }

    // Fallback cục bộ nếu WebSocket chưa kết nối
    setOccupiedSeats((prev) => {
      const target = prev[seatId];
      if (target && target.userId !== currentUser.id) {
        return prev;
      }

      const next: Record<string, SeatedUser> = { ...prev };
      if (target && target.userId === currentUser.id) {
        delete next[seatId];
        return next;
      }

      for (const [existingSeatId, occupant] of Object.entries(next)) {
        if (occupant.userId === currentUser.id) {
          delete next[existingSeatId];
        }
      }

      next[seatId] = {
        userId: currentUser.id,
        username: currentUser.username,
        displayName: currentUser.displayName,
        avatarId: currentUser.avatarId,
        status: isRunning ? 'FOCUSING' : 'IDLE',
      };
      return next;
    });
  };

  // --- To-do Handlers ---
  const handleAddTodo = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = newTaskName.trim();
    if (!trimmed) return;

    try {
      setTodoError(null);
      const created = await createTodo(trimmed);
      setTodos((prev) => [created, ...prev]);
      setNewTaskName('');
    } catch (error) {
      setTodoError(extractApiErrorMessage(error, 'Không thể thêm công việc mới.'));
    }
  };

  const handleToggleTodo = async (todo: TodoItem) => {
    try {
      setTodoError(null);
      const updated = await updateTodo(todo.id, {
        taskName: todo.taskName,
        isCompleted: !todo.isCompleted,
      });
      setTodos((prev) => prev.map((item) => (item.id === todo.id ? updated : item)));
    } catch (error) {
      setTodoError(extractApiErrorMessage(error, 'Không thể cập nhật trạng thái công việc.'));
    }
  };

  const handleDeleteTodo = async (id: number) => {
    try {
      setTodoError(null);
      await deleteTodo(id);
      setTodos((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      setTodoError(extractApiErrorMessage(error, 'Không thể xóa công việc.'));
    }
  };

  // --- Pomodoro Handlers ---
  const handleStartPomodoro = () => {
    setSessionNotice(null);
    const endTime = Date.now() + secondsLeft * 1000;
    localStorage.setItem(
      pomoStorageKey,
      JSON.stringify({ isRunning: true, endTime, secondsLeft } satisfies StoredPomodoroState),
    );
    setIsRunning(true);
    sendUpdateStatus('FOCUSING');
  };

  const handlePausePomodoro = () => {
    localStorage.setItem(
      pomoStorageKey,
      JSON.stringify({ isRunning: false, secondsLeft } satisfies StoredPomodoroState),
    );
    setIsRunning(false);
    sendUpdateStatus('BREAK');
  };

  const handleResetPomodoro = () => {
    localStorage.removeItem(pomoStorageKey);
    setIsRunning(false);
    setSecondsLeft(POMODORO_SECONDS);
    setSessionNotice(null);
    sendUpdateStatus('IDLE');
  };

  // --- Logout Handler ---
  const handleLogout = () => {
    disconnectCafeSocket();
    localStorage.removeItem(pomoStorageKey);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    if (onLogout) {
      onLogout();
    }
  };

  const occupiedCount = Object.keys(occupiedSeats).length;

  return (
    <div className="min-h-screen bg-[#120c09] text-[#f5eadc] relative overflow-x-hidden flex flex-col items-center justify-center p-3 sm:p-5">
      {/* Ambient Cozy Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(217,119,6,0.12),transparent_65%)]"
      />

      {/* CENTER: KHUNG HÌNH QUÁN CAFE 16:9 */}
      <main className="relative z-10 w-full max-w-6xl flex flex-col items-center gap-3">
        <div className="w-full flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <h1 className="text-base sm:text-lg font-bold text-amber-300 flex items-center gap-2">
              <span aria-hidden="true">☕</span>
              <span>Chill Cafe — Phòng Học Cozy Lofi</span>
            </h1>
            <p className="text-xs text-stone-400 flex items-center gap-2">
              <span>
                Click vào ghế trống để chọn chỗ ngồi ({occupiedCount}/{CAFE_SEATS.length} ghế đang có khách).
              </span>
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium ${
                  isSocketConnected
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-stone-800 text-stone-400 border border-stone-700'
                }`}
              >
                <span aria-hidden="true">{isSocketConnected ? '●' : '○'}</span>
                {isSocketConnected ? 'Realtime' : 'Offline'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMarkers((v) => !v)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition cursor-pointer ${showMarkers
              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
              : 'bg-[#211712] border-amber-900/50 text-stone-300 hover:border-amber-700'
              }`}
          >
            {showMarkers ? 'Ẩn vị trí ghế' : 'Hiện vị trí ghế'}
          </button>
        </div>

        <div className="w-full aspect-video relative overflow-hidden rounded-2xl border-4 border-[#2b1e17] shadow-2xl bg-stone-900">
          {/* LAYER z-0: TƯỜNG & SÀN NHÀ */}
          <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
            {Array.from({ length: 10 }).map((_, i) => (
              <PixelSprite
                key={`wall-${i}`}
                sprite={SPRITES.wallSage}
                x={i * 32}
                y={0}
                zClass="z-0"
              />
            ))}
            {Array.from({ length: 10 }).map((_, col) =>
              [48, 144].map((rowY, rowIdx) => (
                <PixelSprite
                  key={`floor-${col}-${rowIdx}`}
                  sprite={SPRITES.floorWood}
                  x={col * 32}
                  y={rowY}
                  zClass="z-0"
                />
              )),
            )}
          </div>

          {/* DECOR TRÊN TƯỜNG & GÓC PHÒNG (z-10) */}
          <PixelSprite sprite={SPRITES.door} x={10} y={9} zClass="z-10" />
          <PixelSprite sprite={SPRITES.welcomeMat} x={3} y={49} zClass="z-10" />
          <PixelSprite sprite={SPRITES.windowA} x={48} y={14} zClass="z-10" />
          <PixelSprite sprite={SPRITES.painting} x={84} y={16} zClass="z-10" />
          <PixelSprite sprite={SPRITES.wallClock} x={116} y={12} zClass="z-10" />
          <PixelSprite sprite={SPRITES.worldMap} x={138} y={16} zClass="z-10" />
          <PixelSprite sprite={SPRITES.menuVine} x={202} y={10} zClass="z-10" />
          <PixelSprite sprite={SPRITES.windowB} x={278} y={14} zClass="z-10" />

          <PixelSprite sprite={SPRITES.hangingPlantA} x={34} y={4} zClass="z-10" />
          <PixelSprite sprite={SPRITES.hangingPlantB} x={172} y={4} zClass="z-10" />
          <PixelSprite sprite={SPRITES.hangingPlantA} x={262} y={4} zClass="z-10" />

          {/* GÓC SÁCH & CÂY XANH */}
          <PixelSprite sprite={SPRITES.bookshelfTall} x={42} y={32} zClass="z-10" />
          <PixelSprite sprite={SPRITES.bookTable} x={72} y={42} zClass="z-10" />
          <PixelSprite sprite={SPRITES.mediumFern} x={120} y={40} zClass="z-10" />
          <PixelSprite sprite={SPRITES.cat} x={46} y={77} zClass="z-10" />

          {/* GÓC QUẦY ORDER (Barista z-20 đứng sau quầy z-30) */}
          <PixelSprite sprite={SPRITES.avatarBarista} x={206} y={36} zClass="z-20" />
          <PixelSprite sprite={SPRITES.orderCounter} x={188} y={48} zClass="z-30" />
          <PixelSprite sprite={SPRITES.espressoMachine} x={194} y={34} zClass="z-30" />
          <PixelSprite sprite={SPRITES.pastryCase} x={228} y={46} zClass="z-30" />
          <PixelSprite sprite={SPRITES.tallPalm} x={292} y={30} zClass="z-10" />
          <PixelSprite sprite={SPRITES.beanSacks} x={285} y={66} zClass="z-10" />
          <PixelSprite sprite={SPRITES.aFrameSign} x={10} y={136} zClass="z-10" />
          <PixelSprite sprite={SPRITES.mediumFern} x={290} y={142} zClass="z-10" />

          {/* 7 BỘ BÀN GHẾ */}
          {TABLE_SETS.map((set) => {
            const leftChair =
              set.chairType === 'armchair' ? SPRITES.armchairRight : SPRITES.chairRight;
            const rightChair =
              set.chairType === 'armchair' ? SPRITES.armchairRight : SPRITES.chairLeft;

            return (
              <React.Fragment key={set.id}>
                <PixelSprite
                  sprite={leftChair}
                  x={set.leftChairX}
                  y={set.leftChairY}
                  zClass="z-10"
                />
                <PixelSprite
                  sprite={rightChair}
                  x={set.rightChairX}
                  y={set.rightChairY}
                  flipX={set.chairType === 'armchair'}
                  zClass="z-10"
                />
                <PixelSprite
                  sprite={set.tableSprite}
                  x={set.tableX}
                  y={set.tableY}
                  zClass="z-30"
                />
                {set.hasCup && (
                  <PixelSprite
                    sprite={SPRITES.coffeeCup}
                    x={set.tableX + 5}
                    y={set.tableY + 4}
                    zClass="z-30"
                  />
                )}
                {set.hasCake && (
                  <PixelSprite
                    sprite={SPRITES.cakeSlice}
                    x={set.tableX + 13}
                    y={set.tableY + 5}
                    zClass="z-30"
                  />
                )}
              </React.Fragment>
            );
          })}

          {/* LAYER z-20: NHÂN VẬT NGỒI VÀO GHẾ */}
          {CAFE_SEATS.map((seat) => {
            const occupant = occupiedSeats[seat.id];
            if (!occupant) return null;

            const avatarW = pctX(SPRITES.avatarBarista.w);
            const avatarH = pctY(SPRITES.avatarBarista.h);
            const avatarSrc = `/assets/${occupant.avatarId || 'avatar_1'}.png`;

            return (
              <div
                key={`avatar-${seat.id}`}
                className="absolute z-20 pointer-events-none select-none"
                style={{
                  left: `${seat.left}%`,
                  top: `${seat.top}%`,
                  width: `${avatarW}%`,
                  height: `${avatarH}%`,
                  transform: 'translate(-50%, -62%)',
                }}
              >
                <span className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-stone-950/85 px-1.5 py-0.5 text-[9px] font-semibold text-amber-200 border border-amber-500/30 flex items-center gap-1">
                  <span>{occupant.displayName}</span>
                  {occupant.status === 'FOCUSING' && (
                    <span title="Đang tập trung" className="text-emerald-400">🔥</span>
                  )}
                  {occupant.status === 'BREAK' && (
                    <span title="Đang nghỉ" className="text-sky-300">☕</span>
                  )}
                </span>
                <img
                  src={avatarSrc}
                  alt={occupant.displayName}
                  className="w-full h-full object-contain"
                  style={{
                    imageRendering: 'pixelated',
                    transform: seat.facing === 'left' ? 'scaleX(-1)' : undefined,
                  }}
                />
              </div>
            );
          })}

          {/* LAYER z-40: VÙNG CLICK CHỌN GHẾ */}
          {CAFE_SEATS.map((seat) => {
            const isOccupied = seat.id in occupiedSeats;
            return (
              <button
                key={`hitbox-${seat.id}`}
                type="button"
                aria-label={`${seat.label} — ${isOccupied ? 'Đứng dậy' : 'Ngồi vào ghế'}`}
                onClick={() => toggleSeat(seat.id)}
                title={`${seat.label} — Click để ${isOccupied ? 'đứng dậy' : 'ngồi thử'}`}
                className={`absolute z-40 -translate-x-1/2 -translate-y-1/2 rounded-full transition cursor-pointer flex items-center justify-center ${showMarkers
                  ? isOccupied
                    ? 'w-5 h-5 bg-emerald-500/35 border-2 border-emerald-300 hover:bg-rose-500/40 hover:border-rose-300'
                    : 'w-5 h-5 bg-amber-400/25 border-2 border-dashed border-amber-300 hover:scale-125 hover:bg-amber-400/50'
                  : 'w-7 h-9 bg-transparent hover:bg-amber-300/15'
                  }`}
                style={{
                  left: `${seat.left}%`,
                  top: `${seat.top}%`,
                }}
              >
                {showMarkers && (
                  <span className="text-[9px] font-bold text-white drop-shadow">
                    {seat.id.replace('seat-', '')}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </main>

      {/* FLOATING CORNER WIDGETS CONTAINER */}
      <div className="w-full max-w-6xl mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 lg:block">
        {/* 1. GÓC TRÊN BÊN TRÁI — BẢNG TO-DO LIST */}
        <aside
          aria-label="Bảng công việc To-do List"
          className="lg:fixed lg:top-4 lg:left-4 lg:z-50 w-full lg:w-76 rounded-2xl border border-amber-900/50 bg-[#211712]/90 backdrop-blur-md shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-amber-900/40 bg-[#1a110d]/80">
            <div className="flex items-center gap-2">
              <span aria-hidden="true">📝</span>
              <h2 className="text-sm font-bold text-amber-200">To-do List</h2>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 font-medium">
                {todos.filter((t) => t.isCompleted).length}/{todos.length}
              </span>
            </div>
            <button
              type="button"
              aria-expanded={!todoCollapsed}
              aria-controls={todoListId}
              onClick={() => setTodoCollapsed((v) => !v)}
              className="text-xs text-stone-400 hover:text-amber-200 px-2 py-1 rounded-md cursor-pointer"
            >
              {todoCollapsed ? 'Mở' : 'Thu gọn'}
            </button>
          </div>

          {!todoCollapsed && (
            <div id={todoListId} className="p-3.5 space-y-3">
              <form onSubmit={handleAddTodo} className="flex gap-2">
                <label htmlFor="new-todo-input" className="sr-only">
                  Tên công việc mới
                </label>
                <input
                  id="new-todo-input"
                  type="text"
                  value={newTaskName}
                  onChange={(e) => setNewTaskName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.nativeEvent.isComposing) return;
                  }}
                  placeholder="Thêm việc cần làm..."
                  className="flex-1 min-w-0 rounded-xl border border-amber-900/60 bg-[#140e0b] px-3 py-2 text-xs text-amber-50 placeholder:text-stone-500 focus-visible:outline-2 focus-visible:outline-amber-400"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs transition cursor-pointer shrink-0"
                >
                  Thêm
                </button>
              </form>

              {todoError && (
                <p role="alert" className="text-[11px] text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-lg px-2.5 py-1.5">
                  {todoError}
                </p>
              )}

              <ul className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {todos.length === 0 ? (
                  <li className="text-xs text-stone-500 text-center py-4">
                    Chưa có công việc nào. Thêm mục tiêu cho buổi học nhé!
                  </li>
                ) : (
                  todos.map((todo) => {
                    const checkId = `todo-check-${todo.id}`;
                    return (
                      <li
                        key={todo.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[#160f0c]/80 border border-amber-950/70 px-2.5 py-2"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <input
                            id={checkId}
                            type="checkbox"
                            checked={todo.isCompleted}
                            onChange={() => handleToggleTodo(todo)}
                            className="w-4 h-4 accent-amber-500 rounded cursor-pointer shrink-0"
                          />
                          <label
                            htmlFor={checkId}
                            className={`text-xs truncate cursor-pointer select-none ${todo.isCompleted
                              ? 'line-through text-stone-500'
                              : 'text-amber-50'
                              }`}
                          >
                            {todo.taskName}
                          </label>
                        </div>
                        <button
                          type="button"
                          aria-label={`Xóa công việc ${todo.taskName}`}
                          onClick={() => handleDeleteTodo(todo.id)}
                          className="text-[11px] text-stone-500 hover:text-rose-400 px-1.5 py-0.5 rounded cursor-pointer shrink-0"
                        >
                          Xóa
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          )}
        </aside>

        {/* 2. GÓC TRÊN BÊN PHẢI — ĐỒNG HỒ POMODORO & THỐNG KÊ */}
        <aside
          aria-label="Đồng hồ Pomodoro và Thống kê"
          className="lg:fixed lg:top-4 lg:right-4 lg:z-50 w-full lg:w-72 rounded-2xl border border-amber-900/50 bg-[#211712]/90 backdrop-blur-md shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-amber-900/40 bg-[#1a110d]/80">
            <div className="flex items-center gap-2">
              <span aria-hidden="true">⏱️</span>
              <h2 className="text-sm font-bold text-amber-200">Pomodoro Focus</h2>
            </div>
            <button
              type="button"
              aria-expanded={!pomoCollapsed}
              aria-controls={pomoBodyId}
              onClick={() => setPomoCollapsed((v) => !v)}
              className="text-xs text-stone-400 hover:text-amber-200 px-2 py-1 rounded-md cursor-pointer"
            >
              {pomoCollapsed ? 'Mở' : 'Thu gọn'}
            </button>
          </div>

          {!pomoCollapsed && (
            <div id={pomoBodyId} className="p-4 space-y-3">
              <div className="text-center rounded-xl bg-[#140e0b] border border-amber-900/50 py-3 px-2">
                <div
                  aria-live="off"
                  className="text-3xl font-bold tracking-wider text-amber-300 tabular-nums"
                >
                  {formatTimer(secondsLeft)}
                </div>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  {isRunning ? 'Đang tập trung...' : 'Sẵn sàng cho phiên 25 phút'}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {!isRunning ? (
                  <button
                    type="button"
                    onClick={handleStartPomodoro}
                    className="py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs transition cursor-pointer"
                  >
                    Start
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handlePausePomodoro}
                    className="py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-stone-950 font-bold text-xs transition cursor-pointer"
                  >
                    Pause
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePausePomodoro}
                  disabled={!isRunning}
                  className="py-2 rounded-xl bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-stone-200 font-semibold text-xs transition cursor-pointer"
                >
                  Tạm dừng
                </button>
                <button
                  type="button"
                  onClick={handleResetPomodoro}
                  className="py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-semibold text-xs transition cursor-pointer"
                >
                  Reset
                </button>
              </div>

              {sessionNotice && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-lg bg-emerald-950/60 border border-emerald-500/40 px-2.5 py-1.5 text-[11px] text-emerald-200 text-center"
                >
                  {sessionNotice}
                </div>
              )}

              {/* Khung Thống kê */}
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-amber-900/40">
                <div className="rounded-xl bg-[#160f0c] p-2.5 text-center">
                  <div className="text-[10px] text-stone-400 uppercase tracking-wide">
                    Hôm nay
                  </div>
                  <div className="text-sm font-bold text-amber-200 tabular-nums mt-0.5">
                    {stats.todayMinutes} phút
                  </div>
                </div>
                <div className="rounded-xl bg-[#160f0c] p-2.5 text-center">
                  <div className="text-[10px] text-stone-400 uppercase tracking-wide">
                    Tổng cộng
                  </div>
                  <div className="text-sm font-bold text-emerald-300 tabular-nums mt-0.5">
                    {stats.totalMinutes} phút
                  </div>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* 3. GÓC DƯỚI BÊN TRÁI — QUẦY ORDER NHẠC YOUTUBE (JUKEBOX QUEUE) */}
        <JukeboxWidget
          currentUserName={currentUser.displayName}
          currentUsername={currentUser.username}
          musicState={musicState}
          externalError={musicError}
          onClearExternalError={() => setMusicError(null)}
        />

        {/* 4. GÓC DƯỚI BÊN PHẢI — THÔNG TIN & NÚT ĐĂNG XUẤT */}
        <aside
          aria-label="Tài khoản và Đăng xuất"
          className="lg:fixed lg:bottom-4 lg:right-4 lg:z-50 w-full lg:w-auto rounded-2xl border border-amber-900/50 bg-[#211712]/90 backdrop-blur-md shadow-2xl px-4 py-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-sm shrink-0">
              <span aria-hidden="true">☕</span>
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-amber-100 truncate">
                {currentUser.displayName}
              </div>
              <div className="text-[10px] text-stone-400 truncate">
                @{currentUser.username} • {currentUser.avatarId}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-200 text-xs font-semibold transition cursor-pointer shrink-0"
          >
            Đăng xuất
          </button>
        </aside>
      </div>
    </div>
  );
}
