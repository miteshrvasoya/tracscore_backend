import {db} from "./db";

export class dbAuctionPlayers extends db {
  constructor() {
    super();
    this.table = "auction_players";
  }

  // Add players to auction
  async addPlayersToAuction(auctionId: number, players: any[]) {
    const playersData = players.map((player, index) => ({
      auction_id: auctionId,
      player_id: player.player_id,
      base_price: player.base_price,
      status: 'unsold',
      nomination_order: index + 1
    }));

    return await this.insertBulk(playersData);
  }

  // Get players in auction
  async getAuctionPlayers(auctionId: number, status?: string) {
    let whereConditions = [`auction_players.auction_id = ${auctionId}`];
    
    if (status) {
      whereConditions.push(`auction_players.status = '${status}'`);
    }

    this.where = whereConditions.join(' AND ');
    this.join = `
      LEFT JOIN players p ON p.id = auction_players.player_id
      LEFT JOIN teams t ON t.id = auction_players.sold_to_team_id
    `;
    this.orderBy = "auction_players.nomination_order ASC";

    return this.select(`
      auction_players.*,
      p.first_name,
      p.last_name,
      p.batting_hand,
      p.bowling_hand,
      p.batting_order,
      p.profile_picture,
      t.short_name as sold_to_team_name,
      t.logo_url as sold_to_team_logo
    `);
  }

  // Get auction player by ID
  async getAuctionPlayerById(auctionPlayerId: number) {
    this.where = `auction_players.id = ${auctionPlayerId}`;
    this.join = `LEFT JOIN players p ON p.id = auction_players.player_id`;

    const result = await this.select(`
      auction_players.*,
      p.first_name,
      p.last_name,
      p.batting_hand,
      p.bowling_hand,
      p.batting_order,
      p.profile_picture
    `);

    return result && result[0] ? result[0] : null;
  }

  // Nominate player
  async nominatePlayer(auctionPlayerId: number) {
    this.where = `WHERE id = ${auctionPlayerId}`;
    
    const data = {
      status: 'nominated',
      current_bid: 0,
      nominated_at: new Date().toISOString()
    };

    return await this.update(data);
  }

  // Update player status to bidding
  async setPlayerBidding(auctionPlayerId: number, currentBid: number) {
    this.where = `WHERE id = ${auctionPlayerId}`;
    
    const data = {
      status: 'bidding',
      current_bid: currentBid
    };

    return await this.update(data);
  }

  // Mark player as sold
  async markPlayerSold(auctionPlayerId: number, teamId: number, soldPrice: number) {
    this.where = `WHERE id = ${auctionPlayerId}`;
    
    const data = {
      status: 'sold',
      sold_to_team_id: teamId,
      sold_price: soldPrice,
      sold_at: new Date().toISOString()
    };

    return await this.update(data);
  }

  // Mark player as unsold
  async markPlayerUnsold(auctionPlayerId: number) {
    this.where = `WHERE id = ${auctionPlayerId}`;
    
    const data = {
      status: 'unsold',
      current_bid: null,
      nominated_at: null
    };

    return await this.update(data);
  }

  // Get next unsold player
  async getNextUnsoldPlayer(auctionId: number) {
    this.where = `auction_id = ${auctionId} AND status = 'unsold'`;
    this.join = `LEFT JOIN players p ON p.id = auction_players.player_id`;
    this.orderBy = "nomination_order ASC";
    this.rpp = 1;

    const result = await this.select(`
      auction_players.*,
      p.first_name,
      p.last_name,
      p.batting_hand,
      p.bowling_hand,
      p.batting_order,
      p.profile_picture
    `);

    return result && result[0] ? result[0] : null;
  }

  // Update current bid
  async updateCurrentBid(auctionPlayerId: number, bidAmount: number) {
    this.where = `WHERE id = ${auctionPlayerId}`;
    
    const data = {
      current_bid: bidAmount,
      status: 'bidding'
    };

    return await this.update(data);
  }
}
