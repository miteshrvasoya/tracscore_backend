import {db} from "./db";

export class dbAuctionEvents extends db {
  constructor() {
    super();
    this.table = "auction_events";
  }

  // Log an event
  async logEvent(auctionId: number, eventType: string, eventData: any) {
    const data = {
      auction_id: auctionId,
      event_type: eventType,
      event_data: JSON.stringify(eventData)
    };

    return await this.insert([data]);
  }

  // Get events for auction
  async getAuctionEvents(auctionId: number, limit: number = 50) {
    this.where = `auction_id = ${auctionId}`;
    this.orderBy = "created_at DESC";
    this.rpp = limit;

    return this.select(`
      id,
      auction_id,
      event_type,
      event_data,
      created_at
    `);
  }

  // Get events by type
  async getEventsByType(auctionId: number, eventType: string) {
    this.where = `auction_id = ${auctionId} AND event_type = '${eventType}'`;
    this.orderBy = "created_at DESC";

    return this.select(`
      id,
      auction_id,
      event_type,
      event_data,
      created_at
    `);
  }

  // Get recent events
  async getRecentEvents(auctionId: number, minutes: number = 5) {
    const query = `
      SELECT *
      FROM auction_events
      WHERE auction_id = $1 
        AND created_at >= NOW() - INTERVAL '${minutes} minutes'
      ORDER BY created_at DESC
    `;

    return await this.executeQuery(query, [auctionId]);
  }
}
