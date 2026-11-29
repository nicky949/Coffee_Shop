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
