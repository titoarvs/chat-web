import type { Server as SocketIOServer, Socket } from "socket.io";
import { createHash } from "crypto";

interface Room {
  id: string;
  name: string;
  password: string; // hashed password
  members: Map<string, string>; // socketId -> username
  messages: Array<{
    id: string;
    username: string;
    text: string;
    timestamp: number;
  }>;
  createdAt: number;
}

interface RoomData {
  id: string;
  name: string;
  members: string[];
  createdAt: number;
}

// In-memory storage (in production, use database)
const rooms = new Map<string, Room>();

// Hash password for storage
function hashPassword(password: string): string {
  return createHash("sha256").update(password).digest("hex");
}

// Verify password
function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

export function initWebSocket(io: SocketIOServer) {
  io.on("connection", (socket: Socket) => {
    console.log("[WebSocket] Client connected:", socket.id);

    // Join room handler
    socket.on(
      "join_room",
      (data: {
        roomId: string;
        username: string;
        password: string;
        isCreator: boolean;
      }) => {
        const { roomId, username, password, isCreator } = data;

        console.log("[WebSocket] Join room request:", {
          roomId,
          username,
          isCreator,
        });

        try {
          // Validate input
          if (!roomId || !username || !password) {
            socket.emit("auth_error", "Invalid room credentials");
            return;
          }

          let room = rooms.get(roomId);

          // Create room if creator
          if (isCreator) {
            if (room) {
              socket.emit("auth_error", "Room already exists");
              return;
            }

            // Create new room
            room = {
              id: roomId,
              name: username.split("_")[0] || "Room", // Extract room name from first user
              password: hashPassword(password),
              members: new Map(),
              messages: [],
              createdAt: Date.now(),
            };
            rooms.set(roomId, room);
            console.log("[WebSocket] Room created:", roomId);
          } else {
            // Verify existing room
            if (!room) {
              socket.emit("auth_error", "Room not found");
              return;
            }

            // Verify password
            if (!verifyPassword(password, room.password)) {
              socket.emit("auth_error", "Incorrect password");
              return;
            }
          }

          // Add member to room
          room.members.set(socket.id, username);
          socket.join(roomId);

          // Send room data to user
          const roomData: RoomData = {
            id: room.id,
            name: room.name,
            members: Array.from(room.members.values()),
            createdAt: room.createdAt,
          };

          socket.emit("room_joined", roomData);

          // Send message history
          socket.emit("message_history", room.messages);

          // Notify others
          io.to(roomId).emit("user_joined", {
            username,
            memberCount: room.members.size,
          });

          console.log(
            `[WebSocket] User ${username} joined room ${roomId}. Members: ${room.members.size}`
          );
        } catch (error) {
          console.error("[WebSocket] Join room error:", error);
          socket.emit("auth_error", "Server error");
        }
      }
    );

    // Send message handler
    socket.on(
      "send_message",
      (message: {
        id: string;
        username: string;
        text: string;
        timestamp: number;
      }) => {
        // Find room
        let targetRoom: Room | null = null;
        for (const room of rooms.values()) {
          if (room.members.has(socket.id)) {
            targetRoom = room;
            break;
          }
        }

        if (!targetRoom) {
          console.log("[WebSocket] Message from user not in any room");
          return;
        }

        // Validate message
        if (
          !message.text ||
          message.text.length === 0 ||
          message.text.length > 5000
        ) {
          return;
        }

        // Sanitize message
        const sanitizedMessage = {
          ...message,
          text: message.text.slice(0, 5000),
        };

        // Store message
        targetRoom.messages.push(sanitizedMessage);

        // Broadcast to room
        io.to(targetRoom.id).emit("receive_message", sanitizedMessage);

        console.log(
          `[WebSocket] Message in room ${targetRoom.id} from ${message.username}`
        );
      }
    );

    // Disconnect handler
    socket.on("disconnect", () => {
      // Find room and remove user
      for (const [roomId, room] of rooms.entries()) {
        if (room.members.has(socket.id)) {
          const username = room.members.get(socket.id);
          room.members.delete(socket.id);

          console.log(
            `[WebSocket] User ${username} left room ${roomId}. Members: ${room.members.size}`
          );

          // Notify others
          if (room.members.size > 0) {
            io.to(roomId).emit("user_left", {
              username,
              memberCount: room.members.size,
            });
          } else {
            // Delete empty room after 1 hour
            setTimeout(() => {
              if (room.members.size === 0) {
                rooms.delete(roomId);
                console.log("[WebSocket] Room deleted:", roomId);
              }
            }, 3600000);
          }
          break;
        }
      }

      console.log("[WebSocket] Client disconnected:", socket.id);
    });
  });
}

export { rooms };
