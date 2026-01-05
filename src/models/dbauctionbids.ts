import {db} from "./db";

export class dbAuctionBids extends db {
  constructor() {
    super();
    this.table = "auction_bids";
  }

  // Place a bid
  async placeBid(auctionId: number, auctionPlayerId: number, teamId: number, bidderId: number, bidAmount: number) {
    // First, mark all previous bids as not winning
    await this.executeQuery(
      `UPDATE auction_bids SET is_winning_bid = false 
       WHERE auction_player_id = $1`,
      [auctionPlayerId]
    );

    // Insert new bid as winning bid
    const data = {
      auction_id: auctionId,
      auction_player_id: auctionPlayerId,
      team_id: teamId,
      bidder_id: bidderId,
      bid_amount: bidAmount,
      is_winning_bid: true
    };

    return await this.insert([data]);
  }

  // Get bids for a player
  async getBidsForPlayer(auctionPlayerId: number, limit: number = 10) {
    this.where = `auction_bids.auction_player_id = ${auctionPlayerId}`;
    this.join = `
      LEFT JOIN teams t ON t.id = auction_bids.team_id
      LEFT JOIN players p ON p.id = auction_bids.bidder_id
    `;
    this.orderBy = "auction_bids.bid_timestamp DESC";
    this.rpp = limit;

    return this.select(`
      auction_bids.*,
      t.short_name as team_name,
      t.logo_url as team_logo,
      p.first_name as bidder_first_name,
      p.last_name as bidder_last_name
    `);
  }

  // Get winning bid for player
  async getWinningBid(auctionPlayerId: number) {
    this.where = `auction_player_id = ${auctionPlayerId} AND is_winning_bid = true`;
    this.join = `LEFT JOIN teams t ON t.id = auction_bids.team_id`;

    const result = await this.select(`
      auction_bids.*,
      t.short_name as team_name,
      t.logo_url as team_logo
    `);

    return result && result[0] ? result[0] : null;
  }

  // Get all bids in auction
  async getAuctionBids(auctionId: number) {
    this.where = `auction_bids.auction_id = ${auctionId}`;
    this.join = `
      LEFT JOIN teams t ON t.id = auction_bids.team_id
      LEFT JOIN auction_players ap ON ap.id = auction_bids.auction_player_id
      LEFT JOIN players p ON p.id = ap.player_id
    `;
    this.orderBy = "auction_bids.bid_timestamp DESC";

    return this.select(`
      auction_bids.*,
      t.short_name as team_name,
      p.first_name,
      p.last_name
    `);
  }

  // Get bid statistics
  async getBidStatistics(auctionId: number) {
    const query = `
      SELECT 
        COUNT(*) as total_bids,
        COUNT(DISTINCT team_id) as teams_participated,
        MAX(bid_amount) as highest_bid,
        AVG(bid_amount) as average_bid
      FROM auction_bids
      WHERE auction_id = $1
    `;

    const result = await this.executeQuery(query, [auctionId]);
    return result && result[0] ? result[0] : null;
  }
}
