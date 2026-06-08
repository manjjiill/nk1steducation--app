import { io, Socket } from "socket.io-client";
import { getAccessToken } from "./auth/token-store";

let socket: Socket | null = null;

export function getSocket() {
  if (socket) {
    return socket;
  }

  socket = io(process.env.EXPO_PUBLIC_API_URL, {
    transports: ["websocket"],
    autoConnect: true,
    auth: async (cb) => {
      const token = await getAccessToken();

      cb({
        token,
      });
    },
  });

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
