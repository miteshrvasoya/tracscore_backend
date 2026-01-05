import {db} from "./db";

export class dbAuctionTeams extends db {
  constructor() {
    super();
    this.table = "auction_teams";
  }

  // Add teams to auction
  async addTeamsToAuction(auctionId: number, teamIds: number[], basePurse: number, maxPlayers: number, maxOverseas: number) {
    const teamsData = teamIds.map(teamId => ({
      auction_id: auctionId,
      team_id: teamId,
      remaining_purse: basePurse,
      players_bought: 0,
      slots_remaining: maxPlayers,
      overseas_slots_remaining: maxOverseas
    }));

    return await this.insertBulk(teamsData);
  }

  // Get teams in auction
  async getAuctionTeams(auctionId: number) {
    this.where = `auction_teams.auction_id = ${auctionId}`;
    this.join = `
      LEFT JOIN teams t ON t.id = auction_teams.team_id
      LEFT JOIN players p ON p.id = auction_teams.manager_id
    `;

    return this.select(`
      auction_teams.*,
      t.full_name as team_name,
      t.short_name as team_code,
      t.logo_url as team_logo,
      p.first_name as manager_first_name,
      p.last_name as manager_last_name
    `);
  }

  // Get team by ID in auction
  async getAuctionTeamById(auctionTeamId: number) {
    this.where = `auction_teams.id = ${auctionTeamId}`;
    this.join = `LEFT JOIN teams t ON t.id = auction_teams.team_id`;

    const result = await this.select(`
      auction_teams.*,
      t.full_name as team_name,
      t.short_name as team_code,
      t.logo_url as team_logo
    `);

    return result && result[0] ? result[0] : null;
  }

  // Update team purse and slots
  async updateTeamAfterBid(auctionId: number, teamId: number, bidAmount: number, isOverseas: boolean = false) {
    const query = `
      UPDATE auction_teams
      SET remaining_purse = remaining_purse - $1,
          players_bought = players_bought + 1,
          slots_remaining = slots_remaining - 1,
          overseas_slots_remaining = CASE 
            WHEN $2::boolean THEN overseas_slots_remaining - 1 
            ELSE overseas_slots_remaining 
          END
      WHERE auction_id = $3 AND team_id = $4
      RETURNING *
    `;

    const result = await this.executeQuery(query, [bidAmount, isOverseas, auctionId, teamId]);
    return result && result[0] ? result[0] : null;
  }

  // Check if team can bid
  async canTeamBid(auctionId: number, teamId: number, bidAmount: number) {
    this.where = `auction_id = ${auctionId} AND team_id = ${teamId}`;
    const result = await this.select('remaining_purse, slots_remaining');
    
    if (!result || result.length === 0) {
      return { canBid: false, reason: 'Team not found in auction' };
    }

    const team = result[0];
    
    if (team.slots_remaining <= 0) {
      return { canBid: false, reason: 'No slots remaining' };
    }

    if (team.remaining_purse < bidAmount) {
      return { canBid: false, reason: 'Insufficient purse' };
    }

    return { canBid: true };
  }
}
