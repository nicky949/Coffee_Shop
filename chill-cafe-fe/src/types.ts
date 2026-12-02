export type AvatarId = 'avatar_1' | 'avatar_2' | 'avatar_3' | 'avatar_4';

export interface UserProfile {
  id: number;
  username: string;
  displayName: string;
  avatarId: AvatarId | string;
  token: string;
}

export interface TodoItem {
  id: number;
  taskName: string;
  isCompleted: boolean;
  createdAt?: string;
}

export interface SessionStats {
  todayMinutes: number;
  totalMinutes: number;
  totalSessions: number;
}

export interface JukeboxSong {
  id: string;
  videoId: string;
  title: string;
  youtubeUrl: string;
  orderedBy: string;
  isDefault?: boolean;
}

export type SeatStatus = 'IDLE' | 'FOCUSING' | 'BREAK';

export interface SeatOccupant {
  seatId: number;
  userId: number;
  username: string;
  displayName: string;
  avatarId: string;
  status: SeatStatus;
}

export interface ServerSongItem {
  songId: string;
  videoId: string;
  title: string;
  orderedBy: string;
  orderedByUsername: string;
  startedAt: number | null;
}

export interface CafeMusicState {
  currentSong: ServerSongItem | null;
  queue: ServerSongItem[];
}
