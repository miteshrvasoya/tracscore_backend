import {db} from "./db";

export class dbTeams extends db {
  constructor() {
    super();
    this.table = "teams";
  }

  async fetchTeamsList(teams_id: number[]) {
    this.where = ` id IN (${teams_id.join(", ")})`;

    return this.select(" id as team_id, short_name, full_name, logo_url, team_captain");
  }

  async fetchOrganizersTeams(organizer_id: number) {
    this.where = ` organization_id = ${organizer_id}`;
    return this.select(" id as team_id, short_name, full_name, logo_url, created_by as organizer_id");
  }

  async addNewTeams(newTeamData: any[]) {
    console.log("New Team Data:", newTeamData);
    let data = {
      full_name: newTeamData[0].team_full_name,
      short_name: newTeamData[0].team_short_name,
      founded_year: newTeamData[0].foundation_year,
      organization_id: newTeamData[0].organizer_id,
      logo_url: newTeamData[0].logo_url,
    };

    return await this.insert([data]);
  }

  // Find a team by code or name
  async findByCodeOrName(code: string, name: string) {
    console.log('code: ', code);
    console.log('name: ', name);
    this.where = `short_name ILIKE '${code}' OR full_name ILIKE '${name}'`;
    const result = await this.select("id, full_name, short_name");
    return result && result[0] ? result[0] : null;
  }

  // Get all teams with optional filters
  async selectAllTeams(filters: any = {}) {
    let whereConditions: string[] = [];
    
    if (filters.type) {
      whereConditions.push(`type = '${filters.type}'`);
    }
    if (filters.country) {
      whereConditions.push(`country = '${filters.country}'`);
    }
    if (filters.organization_id) {
      whereConditions.push(`organization_id = ${filters.organization_id}`);
    }

    this.where = whereConditions.length > 0 ? whereConditions.join(' AND ') : '';
    return this.select(`
      id, 
      full_name, 
      short_name, 
      logo_url, 
      founded_year,
      team_captain,
      organization_id,
      type,
      country,
      home_ground,
      description,
      colors,
      created_at
    `);
  }

  // Get team by ID
  async selectTeamById(teamId: number) {
    this.where = `id = ${teamId}`;
    const result = await this.select(`
      id, 
      full_name, 
      short_name, 
      logo_url, 
      founded_year,
      team_captain,
      organization_id,
      type,
      country,
      home_ground,
      description,
      colors,
      created_at
    `);
    return result && result[0] ? result[0] : null;
  }

  // Update team
  async updateTeam(teamId: number, updateData: any) {
    this.where = `id = ${teamId}`;
    
    const allowedFields = [
      'full_name', 'short_name', 'logo_url', 'founded_year',
      'team_captain', 'type', 'country', 'home_ground', 
      'description', 'colors'
    ];

    const data: any = {};
    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        data[field] = updateData[field];
      }
    });

    return await this.update(data);
  }

  // Delete team
  async deleteTeam(teamId: number) {
    this.where = `id = ${teamId}`;
    return await this.delete();
  }

  // Get team players
  async getTeamPlayers(teamId: number) {
    const query = `
      SELECT 
        p.id,
        p.first_name,
        p.last_name,
        p.phone_number,
        p.email,
        p.batting_hand,
        p.batting_order,
        p.bowling_hand,
        p.bowling_style,
        p.field_position,
        p.date_of_birth,
        p.profile_picture_url
      FROM players p
      INNER JOIN tournament_team_players ttp ON p.id = ttp.player_id
      INNER JOIN tournament_teams tt ON ttp.tournament_team_id = tt.id
      WHERE tt.team_id = ${teamId}
      GROUP BY p.id
    `;

    const pool = await this.pool;
    const result = await pool.query(query);
    return result.rows;
  }

  // Get team matches
  async getTeamMatches(teamId: number) {
    const query = `
      SELECT 
        m.*,
        t.tournament_name,
        t1.short_name as team1_name,
        t2.short_name as team2_name
      FROM matches m
      LEFT JOIN tournaments t ON m.tournament_id = t.id
      LEFT JOIN teams t1 ON m.team1_id = t1.id
      LEFT JOIN teams t2 ON m.team2_id = t2.id
      WHERE m.team1_id = ${teamId} OR m.team2_id = ${teamId}
      ORDER BY m.match_date DESC
    `;

    const pool = await this.pool;
    const result = await pool.query(query);
    return result.rows;
  }

  // Get team tournaments
  async getTeamTournaments(teamId: number) {
    const query = `
      SELECT DISTINCT
        t.id,
        t.tournament_name,
        t.tournament_type,
        t.start_date,
        t.end_date,
        t.location,
        t.status
      FROM tournaments t
      INNER JOIN tournament_teams tt ON t.id = tt.tournament_id
      WHERE tt.team_id = ${teamId}
      ORDER BY t.start_date DESC
    `;

    const pool = await this.pool;
    const result = await pool.query(query);
    return result.rows;
  }
}
