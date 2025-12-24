"use client";

import type React from "react";

import { useEffect, useState, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LogOut, Send, Lock } from "lucide-react";
import { io, type Socket } from "socket.io-client";

interface Message {
  id: string;
  username: string;
  text: string;
  timestamp: number;
}

interface Room {
  id: string;
  name: string;
  members: string[];
  createdAt: number;
}

export default function ChatContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const roomId = searchParams.get("roomId") || "";
  const username = searchParams.get("username") || "";
  const password = searchParams.get("password") || "";
  const isCreator = searchParams.get("isCreator") === "true";

  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [room, setRoom] = useState<Room | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");
  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!roomId || !username || !password) {
      router.push("/");
      return;
    }

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

    const socket = io(apiUrl, {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    socketRef.current = socket;

    // Connection events
    socket.on("connect", () => {
      console.log("[v0] Socket connected to NestJS backend");
      setConnected(true);
      setError("");

      // Join room with authentication
      socket.emit("join_room", {
        roomId,
        username,
        password,
        isCreator,
      });
    });

    socket.on("room_joined", (roomData: Room) => {
      console.log("[v0] Joined room:", roomData);
      setRoom(roomData);
    });

    socket.on("auth_error", (message: string) => {
      console.log("[v0] Auth error:", message);
      setError(message);
      socket.disconnect();
      setTimeout(() => router.push("/"), 2000);
    });

    socket.on("receive_message", (message: Message) => {
      console.log("[v0] Received message:", message);
      setMessages((prev) => [...prev, message]);
    });

    socket.on("message_history", (history: Message[]) => {
      console.log("[v0] Received message history:", history.length);
      setMessages(history);
    });

    socket.on("disconnect", () => {
      console.log("[v0] Socket disconnected");
      setConnected(false);
    });

    socket.on("connect_error", (err) => {
      console.log("[v0] Connection error:", err.message);
      setError("Connection failed: " + err.message);
    });

    return () => {
      socket.disconnect();
    };
  }, [roomId, username, password, isCreator, router]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !socketRef.current?.connected) return;

    const message: Message = {
      id: Math.random().toString(36).substring(7),
      username,
      text: newMessage,
      timestamp: Date.now(),
    };

    socketRef.current.emit("send_message", message);
    setNewMessage("");
  };

  const handleLeaveRoom = () => {
    socketRef.current?.disconnect();
    router.push("/");
  };

  if (!roomId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border p-4">
        <div className="container mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">
              {room?.name || "Chat Room"}
            </h1>
            <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
              <span>ID: {roomId}</span>
              <span className="flex items-center gap-1">
                <Lock className="w-4 h-4" />
                Protected
              </span>
              <span>{room?.members.length || 0} online</span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLeaveRoom}
            className="gap-2 bg-transparent"
          >
            <LogOut className="w-4 h-4" />
            Leave
          </Button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {error && (
          <div className="bg-destructive/10 border border-destructive text-destructive p-3 rounded text-sm">
            {error}
          </div>
        )}

        {messages.length === 0 && (
          <div className="h-full flex items-center justify-center text-muted-foreground">
            <p className="text-center">
              {connected
                ? "No messages yet. Start the conversation!"
                : "Connecting..."}
            </p>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex gap-3 ${
              message.username === username ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-xs lg:max-w-md ${
                message.username === username
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground"
              } rounded-lg px-4 py-2`}
            >
              {message.username !== username && (
                <p className="text-xs font-semibold opacity-75 mb-1">
                  {message.username}
                </p>
              )}
              <p className="break-words">{message.text}</p>
              <p className="text-xs opacity-60 mt-1">
                {new Date(message.timestamp).toLocaleTimeString()}
              </p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="bg-card border-t border-border p-4">
        <form
          onSubmit={handleSendMessage}
          className="container mx-auto flex gap-2"
        >
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder={connected ? "Type a message..." : "Connecting..."}
            disabled={!connected}
            className="flex-1 bg-background border-input"
          />
          <Button
            type="submit"
            disabled={!connected || !newMessage.trim()}
            className="bg-primary hover:bg-primary/90 gap-2"
          >
            <Send className="w-4 h-4" />
            Send
          </Button>
        </form>
      </div>
    </div>
  );
}
