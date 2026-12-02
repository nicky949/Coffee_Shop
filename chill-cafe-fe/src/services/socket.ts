import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import type { CafeMusicState, SeatOccupant, SeatStatus } from '../types';

const WS_ENDPOINT = 'http://localhost:8080/ws-cafe';
const TOPIC_CAFE_SEATS = '/topic/cafe-seats';
const TOPIC_CAFE_MUSIC = '/topic/cafe-music';
const USER_QUEUE_ERRORS = '/user/queue/errors';
const APP_SELECT_SEAT = '/app/cafe.selectSeat';
const APP_UPDATE_STATUS = '/app/cafe.updateStatus';
const APP_MUSIC_ORDER = '/app/music.order';
const APP_MUSIC_NEXT = '/app/music.next';
const APP_MUSIC_SKIP = '/app/music.skip';

let stompClient: Client | null = null;

export function connectCafeSocket(
  token: string,
  onSeatsUpdate: (seats: Record<string, SeatOccupant>) => void,
  onConnectionChange?: (connected: boolean) => void,
  onMusicUpdate?: (musicState: CafeMusicState) => void,
  onUserError?: (message: string) => void,
): void {
  if (!token) return;

  if (stompClient) {
    void stompClient.deactivate();
    stompClient = null;
  }

  const client = new Client({
    webSocketFactory: () => new SockJS(WS_ENDPOINT),
    connectHeaders: {
      Authorization: `Bearer ${token}`,
    },
    reconnectDelay: 5000,
    onConnect: () => {
      onConnectionChange?.(true);

      client.subscribe(TOPIC_CAFE_SEATS, (message) => {
        try {
          const parsed = JSON.parse(message.body) as Record<string, SeatOccupant>;
          onSeatsUpdate(parsed);
        } catch (err) {
          console.error('Failed to parse /topic/cafe-seats payload:', err);
        }
      });

      if (onMusicUpdate) {
        client.subscribe(TOPIC_CAFE_MUSIC, (message) => {
          try {
            const parsed = JSON.parse(message.body) as CafeMusicState;
            onMusicUpdate(parsed);
          } catch (err) {
            console.error('Failed to parse /topic/cafe-music payload:', err);
          }
        });
      }

      if (onUserError) {
        client.subscribe(USER_QUEUE_ERRORS, (message) => {
          try {
            const parsed = JSON.parse(message.body) as { message?: string };
            if (parsed.message) {
              onUserError(parsed.message);
            }
          } catch {
            if (message.body) {
              onUserError(message.body);
            }
          }
        });
      }
    },
    onDisconnect: () => {
      onConnectionChange?.(false);
    },
    onWebSocketClose: () => {
      onConnectionChange?.(false);
    },
    onStompError: (frame) => {
      console.error('STOMP error:', frame.headers['message'], frame.body);
      onConnectionChange?.(false);
    },
  });

  client.activate();
  stompClient = client;
}

export function disconnectCafeSocket(): void {
  if (stompClient) {
    void stompClient.deactivate();
    stompClient = null;
  }
}

export function sendSelectSeat(seatId: number): boolean {
  if (!stompClient || !stompClient.connected) {
    return false;
  }
  stompClient.publish({
    destination: APP_SELECT_SEAT,
    body: JSON.stringify({ seatId }),
  });
  return true;
}

export function sendUpdateStatus(status: SeatStatus): boolean {
  if (!stompClient || !stompClient.connected) {
    return false;
  }
  stompClient.publish({
    destination: APP_UPDATE_STATUS,
    body: JSON.stringify({ status }),
  });
  return true;
}

export function sendOrderMusic(videoId: string, title: string): boolean {
  if (!stompClient || !stompClient.connected) {
    return false;
  }
  stompClient.publish({
    destination: APP_MUSIC_ORDER,
    body: JSON.stringify({ videoId, title }),
  });
  return true;
}

export function sendNextMusic(finishedSongId: string): boolean {
  if (!stompClient || !stompClient.connected) {
    return false;
  }
  stompClient.publish({
    destination: APP_MUSIC_NEXT,
    body: JSON.stringify({ finishedSongId }),
  });
  return true;
}

export function sendSkipMusic(songId: string): boolean {
  if (!stompClient || !stompClient.connected) {
    return false;
  }
  stompClient.publish({
    destination: APP_MUSIC_SKIP,
    body: JSON.stringify({ songId }),
  });
  return true;
}
