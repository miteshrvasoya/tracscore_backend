import {db} from "./db";
import {responseWithData, returnWithDataDefault} from "../utils/custom_types";

export class dbAuctions extends db {
  constructor() {
    super();
    this.table = "auctions";
  }

  // Get all auctions with filters
  async selectAllAuctions(filters: any = {}) {
    let whereConditions: string[] = [];
    
    if (filters.status) {
      whereConditions.push(`status = '${filters.status}'`);
    }
    if (filters.tournament_id) {
      whereConditions.push(`tournament_id = ${filters.tournament_id}`);
    }

    this.where = whereConditions.length > 0 ? whereConditions.join(' AND ') : '';
    this.orderBy = "created_at DESC";
    
    return this.select(`
      id,
      auction_name,
      tournament_id,
      auction_type,
      start_time,
      end_time,
      base_purse_per_team,
      min_bid_increment,
      max_players_per_team,
      max_overseas_players,
      status,
      created_by,
      created_at
    `);
  }

  // Get auction by ID with details
  async selectAuctionById(auctionId: number) {
    this.where = `auctions.id = ${auctionId}`;
    this.join = `
      LEFT JOIN tournaments t ON t.id = auctions.tournament_id
      LEFT JOIN (
        SELECT auction_id, COUNT(*) as total_teams
        FROM auction_teams
        GROUP BY auction_id
      ) at ON at.auction_id = auctions.id
      LEFT JOIN (
        SELECT auction_id, COUNT(*) as total_players
        FROM auction_players
        GROUP BY auction_id
      ) ap ON ap.auction_id = auctions.id
    `;

    const result = await this.select(`
      auctions.*,
      t.title as tournament_name,
      COALESCE(at.total_teams, 0) as teams_count,
      COALESCE(ap.total_players, 0) as players_count
    `);

    return result && result[0] ? result[0] : null;
  }

  // Create auction
  async createAuction(auctionData: any) {
    const data = {
      auction_name: auctionData.auction_name,
      tournament_id: auctionData.tournament_id,
      auction_type: auctionData.auction_type || 'open',
      start_time: auctionData.start_time,
      base_purse_per_team: auctionData.base_purse_per_team,
      min_bid_increment: auctionData.min_bid_increment || 500000,
      max_players_per_team: auctionData.max_players_per_team || 25,
      max_overseas_players: auctionData.max_overseas_players || 8,
      status: 'upcoming',
      created_by: auctionData.created_by
    };

    return await this.insert([data]);
  }

  // Update auction status
  async updateAuctionStatus(auctionId: number, status: string) {
    this.where = `WHERE id = ${auctionId}`;
    const data: any = {
      status: status,
      updated_at: new Date().toISOString()
    };

    if (status === 'completed') {
      data.end_time = new Date().toISOString();
    }

    return await this.update(data);
  }

  // Update auction
  async updateAuction(auctionId: number, updateData: any) {
    this.where = `WHERE id = ${auctionId}`;
    
    const allowedFields = [
      'auction_name', 'start_time', 'base_purse_per_team',
      'min_bid_increment', 'max_players_per_team', 'max_overseas_players'
    ];

    const data: any = {};
    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        data[field] = updateData[field];
      }
    });

    data.updated_at = new Date().toISOString();

    return await this.update(data);
  }

  // Delete auction
  async deleteAuction(auctionId: number) {
    this.where = `id = ${auctionId}`;
    return await this.delete();
  }

  // Get current nominated player
  async getCurrentPlayer(auctionId: number) {
    const query = `
      SELECT ap.*, p.first_name, p.last_name, p.batting_hand, p.bowling_hand,
             p.batting_order, p.profile_picture
      FROM auction_players ap
      LEFT JOIN players p ON p.id = ap.player_id
      WHERE ap.auction_id = $1 AND ap.status IN ('nominated', 'bidding')
      ORDER BY ap.nominated_at DESC
      LIMIT 1
    `;

    const result = await this.executeQuery(query, [auctionId]);
    return result && result[0] ? result[0] : null;
  }
}
