"use client";

import type React from "react";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Lock, MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();
  const [joinRoomId, setJoinRoomId] = useState("");
  const [joinPassword, setJoinPassword] = useState("");
  const [username, setUsername] = useState("");
  const [createRoomName, setCreateRoomName] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [error, setError] = useState("");

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !createRoomName.trim() || !createPassword.trim()) {
      setError("All fields are required");
      return;
    }
    const roomId = Math.random().toString(36).substring(7);
    router.push(
      `/chat?roomId=${roomId}&username=${encodeURIComponent(
        username
      )}&password=${encodeURIComponent(createPassword)}&isCreator=true`
    );
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !joinRoomId.trim() || !joinPassword.trim()) {
      setError("All fields are required");
      return;
    }
    router.push(
      `/chat?roomId=${joinRoomId}&username=${encodeURIComponent(
        username
      )}&password=${encodeURIComponent(joinPassword)}`
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary/30">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-md mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-2 mb-4">
              <MessageSquare className="w-8 h-8 text-primary" />
              <h1 className="text-3xl font-bold text-foreground">SecureChat</h1>
            </div>
            <p className="text-muted-foreground">
              Real-time messaging with password protection
            </p>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="create" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="create">Create Room</TabsTrigger>
              <TabsTrigger value="join">Join Room</TabsTrigger>
            </TabsList>

            {/* Create Room Tab */}
            <TabsContent value="create">
              <Card>
                <CardHeader>
                  <CardTitle>Create New Room</CardTitle>
                  <CardDescription>
                    Start a new secure chat room
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateRoom} className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1.5 block">
                        Your Username
                      </label>
                      <Input
                        placeholder="Enter your name"
                        value={username}
                        onChange={(e) => {
                          setUsername(e.target.value);
                          setError("");
                        }}
                        className="bg-card border-input"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1.5 block">
                        Room Name
                      </label>
                      <Input
                        placeholder="e.g., Team Meeting"
                        value={createRoomName}
                        onChange={(e) => {
                          setCreateRoomName(e.target.value);
                          setError("");
                        }}
                        className="bg-card border-input"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1.5 block flex items-center gap-2">
                        <Lock className="w-4 h-4" />
                        Room Password
                      </label>
                      <Input
                        type="password"
                        placeholder="Create a strong password"
                        value={createPassword}
                        onChange={(e) => {
                          setCreatePassword(e.target.value);
                          setError("");
                        }}
                        className="bg-card border-input"
                      />
                    </div>
                    {error && (
                      <p className="text-destructive text-sm">{error}</p>
                    )}
                    <Button
                      type="submit"
                      className="w-full bg-primary hover:bg-primary/90"
                    >
                      Create Room
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Join Room Tab */}
            <TabsContent value="join">
              <Card>
                <CardHeader>
                  <CardTitle>Join Existing Room</CardTitle>
                  <CardDescription>
                    Enter room ID and password to join
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleJoinRoom} className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1.5 block">
                        Your Username
                      </label>
                      <Input
                        placeholder="Enter your name"
                        value={username}
                        onChange={(e) => {
                          setUsername(e.target.value);
                          setError("");
                        }}
                        className="bg-card border-input"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1.5 block">
                        Room ID
                      </label>
                      <Input
                        placeholder="Enter room ID"
                        value={joinRoomId}
                        onChange={(e) => {
                          setJoinRoomId(e.target.value);
                          setError("");
                        }}
                        className="bg-card border-input"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1.5 block flex items-center gap-2">
                        <Lock className="w-4 h-4" />
                        Room Password
                      </label>
                      <Input
                        type="password"
                        placeholder="Enter room password"
                        value={joinPassword}
                        onChange={(e) => {
                          setJoinPassword(e.target.value);
                          setError("");
                        }}
                        className="bg-card border-input"
                      />
                    </div>
                    {error && (
                      <p className="text-destructive text-sm">{error}</p>
                    )}
                    <Button
                      type="submit"
                      className="w-full bg-primary hover:bg-primary/90"
                    >
                      Join Room
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Footer */}
          <div className="mt-8 p-4 bg-card rounded-lg border border-border text-center">
            <p className="text-sm text-muted-foreground flex items-center justify-center gap-2">
              <Lock className="w-4 h-4" />
              End-to-end password protection
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
