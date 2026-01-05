import { Server } from "socket.io";
import { Server as HTTPServer } from "http";
import {  initializeSocket as initAuctionSocket } from '../services/socketService';

export let io: Server | any = null;

export const initializeSocket = (server: HTTPServer) => {
  // Initialize auction socket service
  io = initAuctionSocket(server);

  console.log("Socket.IO server initialized for auctions and matches");

  // Keep existing match subscription logic
  io.on("connection", (socket: any) => {
    console.log(`New client connected: ${socket.id}`);

    // Match subscriptions (existing functionality)
    socket.on("subscribeToMatch", (matchId: any) => {
      if (!matchId) {
        console.error("Invalid matchId received for subscription");
        return;
      }
      socket.join(`match_${matchId}`);
      console.log(`Client subscribed to match: ${matchId}`);
    });

    socket.on("unsubscribeFromMatch", (matchId: any) => {
      console.log(`Client unsubscribed from match: ${matchId}`);
      socket.leave(`match_${matchId}`);
    });

    socket.on("disconnect", () => {
      console.log(`Client disconnected: ${socket.id}`);
    });
  });

  return io;
};
