import {db} from "./db";
import {dbOrganizers} from "./dborganizers";
import {returnWithData, returnWithDataDefault} from "../utils/custom_types";
import {dbTeams} from "./dbteams";
import {map as lodashMap} from "lodash";
import moment from "moment";
import {dbTournamentTeams} from "./dbtournamentteams";
import { dbMatches } from "./dbmatches";

export class dbTournaments extends db {
  constructor() {
    super();
    this.table = "tournaments";
  }

  // Insert a match into the matches table
  async insertMatch(match_data: any) {
    // Save current table
    const prevTable = this.table;
    // Set table to 'matches'
    this.table = "matches";
    // Insert match data
    const result = await this.insert([match_data]);
    // Restore previous table
    this.table = prevTable;
    return result;
  }

  async fetchSeriesList(series_id: number[]) {
    this.where = ` id IN (${series_id.join(", ")})`;

    return this.select(" id as series_id, title as series_title");
  }

  async addTournament(data: any) {
    let return_data: returnWithData = { ...returnWithDataDefault };
    let organizerObj = new dbOrganizers();
    let teamsObj = new dbTeams();
    let tournamentTeamsObj = new dbTournamentTeams();

    // Get player_id from either player_id or user_id field
    const player_id = data.player_id || data.user_id;
    
    if (!player_id) {
      return_data.message = "player_id is required to create a tournament";
      return return_data;
    }

    // Find organizer ID from player_id
    let findOrganizerId: any[] = await organizerObj.findOrganizerId(player_id);
    if (!findOrganizerId || !findOrganizerId[0] || !findOrganizerId[0].organizer_id) {
      return_data.message = "Organizer not found for the given player_id. Please create an organization first.";
      return return_data;
    }
    const organizer_id = findOrganizerId[0].organizer_id;

    // Prepare tournament data for insertion
    let tournament_data: any = {
      title: data.name,
      type: data.type,
      start_date: data.start_date,
      end_date: data.end_date,
      location: data.location,
      description: data.description || "",
      format: data.format,
      win_points: Number(data.points_for_win),
      draw_points: Number(data.points_for_draw),
      loss_points: Number(data.points_for_loss),
      no_result_points: Number(data.points_for_no_result),
      rules: data.rules || "",
      prizes: data.prizes || "",
      total_teams: data.teams.length,
      max_teams: Number(data.max_teams),
      registration_open: !!data.registration_open,
      public_registration: !!data.public_registration,
      require_approval: !!data.require_approval,
      matches_per_day: Number(data.matches_per_day),
      rest_days: Number(data.rest_days),
      status: data.status,
      organization_id: organizer_id,
    };

    // Insert tournament and get ID
    let tournament_id: number = await this.insert([tournament_data]);
    if (!tournament_id || tournament_id <= 0) {
      return_data.message = "Something went wrong. Please try again later.";
      return return_data;
    }

    // Insert teams if not already present (by code or name)
    let teamIdsMap: Record<string, number> = {};
    for (const team of data.teams) {
      // Try to find team by code or name
      let existing = await teamsObj.findByCodeOrName(team.code, team.name);
      let team_id: number;
      if (existing && existing.id) {
        team_id = existing.id;
      } else {
        // Insert new team
        team_id = await teamsObj.insert([{
          name: team.name,
          code: team.code
        }]);
      }
      teamIdsMap[team.id] = team_id;
    }

    // Insert tournament teams
    let teams_tournament_data: any[] = [];
    for (const team of data.teams) {
      teams_tournament_data.push({
        team_id: teamIdsMap[team.id],
        tournament_id: tournament_id
      });
    }
    await tournamentTeamsObj.insertBulk(teams_tournament_data);

    // Insert matches
    if (data.matches && Array.isArray(data.matches)) {
      for (const match of data.matches) {
        // Insert venue if needed (implement findOrCreateVenue if needed)
        let venue_id = null;
        if (match.venue && match.venue.id) {
          // You may want to check if venue exists and insert if not
          // For now, just use the venue.id as string
          venue_id = match.venue.id;
        }
        // Prepare match data
        let match_data: any = {
          tournament_id: tournament_id,
          match_identifier: match.id,
          team1_id: teamIdsMap[match.team1.id] || null,
          team2_id: teamIdsMap[match.team2.id] || null,
          date: match.date,
          time: match.time,
          venue_id: venue_id,
          stage: match.stage
        };
        // Insert into matches table (implement insertMatch in your db class)
        if (typeof this.insertMatch === "function") {
            // Prepare match data as per matches table DDL
            // Format match_date to 'yyyy-mm-dd hh:mm:ss'
            const matchDateRaw = match.date || match.match_date;
            const matchDateFormatted = matchDateRaw ? moment(matchDateRaw).format("YYYY-MM-DD HH:mm:ss") : null;

            const matchInsertData: any = {
              tournament_id: tournament_id,
              match_date: matchDateFormatted,
              venue: match.venue?.name || null,
              format: match.format || data.format,
              toss_winner_team_id: 0,
              match_winner_team_id: 0,
              longitude: match.longitude || null,
              latitude: match.latitude || null,
              start_time: (match.date + " " + match.time) || (match.date + " " + match.start_time) || null,
              end_time: (match.date + " " + (match.end_time || "00:00:00")) || null,
              status: match.status || "upcoming",
              notes_1: match.notes_1 || null,
              total_overs: match.total_overs || data.total_overs || 0,
              organizer_id: organizer_id,
              current_batting_team: null,
              current_bowling_team: null,
              team_ids: [teamIdsMap[match.team1.id], teamIdsMap[match.team2.id]].join(","),
              toss_decision: null,
              external_match_id: match.id ? String(match.id) : null
            };
            
            console.log('matchInsertData: ', matchInsertData);
            let matchesObj = new dbMatches();
            await matchesObj.addMatch(matchInsertData);
        }
      }
    }

    // Return teams added by the same organizer
    let organizers_teams_list: any[] = await teamsObj.fetchOrganizersTeams(organizer_id);

    return_data.data["organizers_teams_list"] = organizers_teams_list;
    return_data.error = false;
    return_data.data["tournament_id"] = tournament_id;
    return_data.message = "Tournament Added Successfully";
    return return_data;
  }

  async fetchOrganizersTournaments(organizer_id: number) {
    let return_data: returnWithData = {...returnWithDataDefault};

    this.where = ` organization_id = ${organizer_id}`;
    this.join = " LEFT JOIN organizations o ON o.id = tournaments.organization_id";
    this.orderBy = " tournaments.created_at DESC";

    let result = await this.select("tournaments.id as tournament_id, organization_id as organizer_id, title as tournament_title, organization_name as organizer_name, location, DATE(start_date) as start_date, DATE(end_date) as end_date, status ");

    if (!result || result.length == 0) {
      return_data.error = false;
      return_data.message = "No Matches Found";
      return return_data;
    }

    for (let i = 0; i < result.length; i++) {
      let element: any = result[i];
      result[i].start_date = moment(element.start_date).format("DD-MM-YYYY, dddd");
      result[i].end_date = moment(element.end_date).format("DD-MM-YYYY, dddd");
    }

    console.log("Result:", result);

    return_data.error = false;
    return_data.message = "Tournaments List Fetches Successsfully";
    return_data.data = result;
    return return_data;
  }

  async fetchTournamentsByStatus(status: string) {
    let return_data: returnWithData = { ...returnWithDataDefault };

    this.where = `tournaments.status = '${status}'`;
    this.join = `
      LEFT JOIN organizations o ON o.id = tournaments.organization_id
      LEFT JOIN (
        SELECT tournament_id, COUNT(*) as matches, 
               COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) as matchesCompleted
        FROM matches
        GROUP BY tournament_id
      ) m ON m.tournament_id = tournaments.id
    `;
    this.orderBy = "tournaments.start_date ASC";

    let result = await this.select(`
      tournaments.id as id, 
      tournaments.title as name, 
      tournaments.type, 
      tournaments.start_date as startDate, 
      tournaments.end_date as endDate, 
      tournaments.location, 
      tournaments.total_teams as teams, 
      tournaments.status, 
      m.matches, 
      m.matchesCompleted, 
      o.organization_name as organizer_name
    `);

    console.log('result: ', result);
    if (!result || result.length === 0) {
      return_data.error = false;
      return_data.message = "No tournaments found for the given status";
      return return_data;
    }

    return_data.error = false;
    return_data.message = "Tournaments fetched successfully";
    return_data.data = result;
    return return_data;
  }

  // Get tournament by ID
  async getTournamentById(tournamentId: number) {
    this.where = `tournaments.id = ${tournamentId}`;
    this.join = `
      LEFT JOIN organizations o ON o.id = tournaments.organization_id
      LEFT JOIN (
        SELECT tournament_id, COUNT(*) as matches, 
               COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) as matchesCompleted
        FROM matches
        GROUP BY tournament_id
      ) m ON m.tournament_id = tournaments.id
    `;

    const result = await this.select(`
      tournaments.id,
      tournaments.title as name,
      tournaments.type,
      tournaments.start_date,
      tournaments.end_date,
      tournaments.location,
      tournaments.description,
      tournaments.format,
      tournaments.total_teams as teams_count,
      tournaments.status,
      tournaments.win_points,
      tournaments.draw_points,
      tournaments.loss_points,
      tournaments.no_result_points,
      m.matches as matches_count,
      m.matchesCompleted as matches_completed,
      o.organization_name as organizer_name
    `);

    return result && result[0] ? result[0] : null;
  }

  // Update tournament
  async updateTournament(tournamentId: number, updateData: any) {
    this.where = `WHERE id = ${tournamentId}`;
    
    const allowedFields = [
      'title', 'type', 'start_date', 'end_date', 'location', 'description',
      'format', 'status', 'win_points', 'draw_points', 'loss_points',
      'no_result_points', 'rules', 'prizes', 'max_teams', 'registration_open',
      'public_registration', 'require_approval', 'matches_per_day', 'rest_days'
    ];

    const data: any = {};
    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        // Map 'name' to 'title' if present
        if (field === 'title' && updateData['name']) {
          data[field] = updateData['name'];
        } else {
          data[field] = updateData[field];
        }
      }
    });

    return await this.update(data);
  }

  // Delete tournament
  async deleteTournament(tournamentId: number) {
    this.where = `id = ${tournamentId}`;
    return await this.delete();
  }

  // Get tournament matches
  async getTournamentMatches(tournamentId: number) {
    const query = `
      SELECT 
        m.*,
        t1.short_name as team1_name,
        t1.full_name as team1_full_name,
        t2.short_name as  team2_name,
        t2.full_name as team2_full_name
      FROM matches m
      LEFT JOIN teams t1 ON m.team1_id = t1.id
      LEFT JOIN teams t2 ON m.team2_id = t2.id
      WHERE m.tournament_id = $1
      ORDER BY m.match_date ASC
    `;

    const result = await this.executeQuery(query, [tournamentId]);
    return result;
  }

  // Get tournament teams (detailed)
  async getTournamentTeamsDetailed(tournamentId: number) {
    const query = `
      SELECT 
        t.*,
        tt.id as tournament_team_id,
        COUNT(DISTINCT ttp.player_id) as player_count
      FROM tournament_teams tt
      INNER JOIN teams t ON tt.team_id = t.id
      LEFT JOIN tournament_team_players ttp ON ttp.tournament_team_id = tt.id
      WHERE tt.tournament_id = $1
      GROUP BY t.id, tt.id
      ORDER BY t.full_name ASC
    `;

    const result = await this.executeQuery(query, [tournamentId]);
    return result;
  }

  // Get tournament standings
  async getTournamentStandings(tournamentId: number) {
    const query = `
      SELECT 
        t.id as team_id,
        t.short_name,
        t.full_name,
        t.logo_url,
        COUNT(m.id) as matches_played,
        SUM(CASE WHEN m.match_winner_team_id = t.id THEN 1 ELSE 0 END) as wins,
        SUM(CASE WHEN m.status = 'completed' AND m.match_winner_team_id != t.id AND m.match_winner_team_id != 0 THEN 1 ELSE 0 END) as losses,
        SUM(CASE WHEN m.status = 'draw' OR m.match_winner_team_id = 0 THEN 1 ELSE 0 END) as draws,
        SUM(
          CASE 
            WHEN m.match_winner_team_id = t.id THEN (SELECT win_points FROM tournaments WHERE id = m.tournament_id)
            WHEN m.status = 'draw' OR m.match_winner_team_id = 0 THEN (SELECT draw_points FROM tournaments WHERE id = m.tournament_id)
            WHEN m.status = 'completed' THEN (SELECT loss_points FROM tournaments WHERE id = m.tournament_id)
            ELSE 0
          END
        ) as points
      FROM teams t
      INNER JOIN tournament_teams tt ON t.id = tt.team_id
      LEFT JOIN matches m ON m.tournament_id = tt.tournament_id AND (m.team1_id = t.id OR m.team2_id = t.id)
      WHERE tt.tournament_id = $1
      GROUP BY t.id
      ORDER BY points DESC, wins DESC, matches_played ASC
    `;

    const result = await this.executeQuery(query, [tournamentId]);
    return result;
  }
}
