import { Server } from "socket.io";
import { Server as HTTPServer } from "http";

export let io: Server | any = null;

export const initializeSocket = (server: HTTPServer) => {
  io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  console.log("Socket.IO server initialized");

  io.on("connection", (socket: any) => {
    console.log(`New client connected: ${socket.id}`);

    // Client subscribes to a match for live updates
    socket.on("subscribeToMatch", (matchId: any) => {
      if (!matchId) {
        console.error("Invalid matchId received for subscription");
        return;
      }
      socket.join(String(matchId)); // Ensure matchId is treated as a string
      console.log(`Client subscribed to match: ${matchId}`);

      // Debugging: Log members of the room
      console.log(
        `Members in room ${matchId}:`,
        Array.from(io.sockets.adapter.rooms.get(String(matchId)) || [])
      );
    });

    // Client unsubscribes from a match
    socket.on("unsubscribeFromMatch", (matchId: any) => {
      console.log(`Client unsubscribed from match: ${matchId}`);
      socket.leave(String(matchId)); // Leave the match room
    });

    socket.on("disconnect", () => {
      console.log(`Client disconnected: ${socket.id}`);
    });
  });
};
