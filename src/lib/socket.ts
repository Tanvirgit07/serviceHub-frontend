"use client";

import { io, type Socket } from "socket.io-client";
import { API_BASE_URL } from "./api-client";

const SOCKET_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, "");

let socketInstance: Socket | null = null;
let currentToken: string | null = null;

export function getSocket(): Socket | null {
  return socketInstance;
}

export function connectSocket(token: string): Socket {
  if (socketInstance && currentToken === token) {
    if (!socketInstance.connected) socketInstance.connect();
    return socketInstance;
  }
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
  currentToken = token;
  socketInstance = io(SOCKET_URL, {
    auth: { token },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionDelay: 1500,
    reconnectionDelayMax: 10_000,
  });
  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
  currentToken = null;
}

export function emitTyping(conversationId: string, recipientId: string, typing: boolean) {
  if (!socketInstance?.connected) return;
  socketInstance.emit(typing ? "chat:typing" : "chat:stop_typing", { conversationId, recipientId });
}
