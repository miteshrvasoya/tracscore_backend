import { Server as SocketServer } from 'socket.io';
import { Server as HttpServer } from 'http';
import { dbAuctionEvents } from '../models/dbauctionevents';

let io: SocketServer;

export const initializeSocket = (server: HttpServer) => {
  io = new SocketServer(server, {
    cors: {
      origin: "*", // Configure based on your frontend URL in production
      methods: ["GET", "POST"]
    }
  });

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // Join auction room
    socket.on('JOIN_AUCTION', async (data) => {
      const { auction_id, user_id, role } = data;
      const roomName = `auction_${auction_id}`;
      
      socket.join(roomName);
      console.log(`User ${user_id} (${role}) joined auction ${auction_id}`);

      // Send current auction state
      socket.emit('JOINED_AUCTION', {
        auction_id,
        message: 'Successfully joined auction',
        timestamp: new Date().toISOString()
      });

      // Log event
      const eventsObj = new dbAuctionEvents();
      await eventsObj.logEvent(auction_id, 'USER_JOINED', {
        user_id,
        role,
        socket_id: socket.id
      });
    });

    // Leave auction room
    socket.on('LEAVE_AUCTION', async (data) => {
      const { auction_id, user_id } = data;
      const roomName = `auction_${auction_id}`;
      
      socket.leave(roomName);
      console.log(`User ${user_id} left auction ${auction_id}`);

      // Log event
      const eventsObj = new dbAuctionEvents();
      await eventsObj.logEvent(auction_id, 'USER_LEFT', {
        user_id,
        socket_id: socket.id
      });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });

  return io;
};

export const getIO = (): SocketServer => {
  if (!io) {
    throw new Error('Socket.IO not initialized');
  }
  return io;
};

// Emit bid placed event
export const emitBidPlaced = (auctionId: number, data: any) => {
  if (!io) return;
  
  const roomName = `auction_${auctionId}`;
  io.to(roomName).emit('BID_PLACED', {
    event: 'BID_PLACED',
    data: {
      ...data,
      timestamp: new Date().toISOString()
    }
  });
};

// Emit player sold event
export const emitPlayerSold = (auctionId: number, data: any) => {
  if (!io) return;
  
  const roomName = `auction_${auctionId}`;
  io.to(roomName).emit('PLAYER_SOLD', {
    event: 'PLAYER_SOLD',
    data: {
      ...data,
      timestamp: new Date().toISOString()
    }
  });
};

// Emit player unsold event
export const emitPlayerUnsold = (auctionId: number, data: any) => {
  if (!io) return;
  
  const roomName = `auction_${auctionId}`;
  io.to(roomName).emit('PLAYER_UNSOLD', {
    event: 'PLAYER_UNSOLD',
    data: {
      ...data,
      timestamp: new Date().toISOString()
    }
  });
};

// Emit player nominated event
export const emitPlayerNominated = (auctionId: number, data: any) => {
  if (!io) return;
  
  const roomName = `auction_${auctionId}`;
  io.to(roomName).emit('PLAYER_NOMINATED', {
    event: 'PLAYER_NOMINATED',
    data: {
      ...data,
      timer_duration: 60, // 60 seconds default
      timestamp: new Date().toISOString()
    }
  });
};

// Emit auction started event
export const emitAuctionStarted = (auctionId: number, data: any) => {
  if (!io) return;
  
  const roomName = `auction_${auctionId}`;
  io.to(roomName).emit('AUCTION_STARTED', {
    event: 'AUCTION_STARTED',
    data: {
      auction_id: auctionId,
      status: 'live',
      ...data,
      timestamp: new Date().toISOString()
    }
  });
};

// Emit auction paused event
export const emitAuctionPaused = (auctionId: number, data: any) => {
  if (!io) return;
  
  const roomName = `auction_${auctionId}`;
  io.to(roomName).emit('AUCTION_PAUSED', {
    event: 'AUCTION_PAUSED',
    data: {
      auction_id: auctionId,
      status: 'paused',
      ...data,
      timestamp: new Date().toISOString()
    }
  });
};

// Emit auction resumed event
export const emitAuctionResumed = (auctionId: number, data: any) => {
  if (!io) return;
  
  const roomName = `auction_${auctionId}`;
  io.to(roomName).emit('AUCTION_RESUMED', {
    event: 'AUCTION_RESUMED',
    data: {
      auction_id: auctionId,
      status: 'live',
      ...data,
      timestamp: new Date().toISOString()
    }
  });
};

// Emit auction ended event
export const emitAuctionEnded = (auctionId: number, data: any) => {
  if (!io) return;
  
  const roomName = `auction_${auctionId}`;
  io.to(roomName).emit('AUCTION_ENDED', {
    event: 'AUCTION_ENDED',
    data: {
      auction_id: auctionId,
      status: 'completed',
      ...data,
      timestamp: new Date().toISOString()
    }
  });
};
