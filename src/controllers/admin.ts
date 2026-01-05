import {Request, Response} from "express";
import {responseWithData, returnWithDataDefault} from "../utils/custom_types";
import {sendResponse} from "../utils/functions";
import {dbMatches} from "../models/dbmatches";
import {dbTournaments} from "../models/dbtournaments";
import {dbPlayers} from "../models/dbplayers";
import {dbTeams} from "../models/dbteams";

// Get dashboard statistics
export const getDashboardStats = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    let matchesObj = new dbMatches();
    
    // Get total counts
    const statsQuery = `
      SELECT 
        (SELECT COUNT(*) FROM matches) as total_matches,
        (SELECT COUNT(*) FROM matches WHERE status = 'live') as live_matches,
        (SELECT COUNT(*) FROM tournaments WHERE status = 'active') as active_tournaments,
        (SELECT COUNT(*) FROM players) as total_players,
        (SELECT COUNT(*) FROM teams) as total_teams
    `;
    
    const result = await matchesObj.executeQuery(statsQuery);
    const stats = result[0];

    return_data.error = false;
    return_data.data = stats;
    return_data.message = "Dashboard stats fetched successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching dashboard stats";
  }

  sendResponse(res, return_data);
}

// Get recent matches for admin
export const getRecentMatches = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    let matchesObj = new dbMatches();
    matchesObj.orderBy = "match_date DESC";
    matchesObj.rpp = 10;
    
    const matches = await matchesObj.select(`
      id,
      tournament_id,
      team1_id,
      team2_id,
      match_date,
      venue,
      status,
      match_winner_team_id
    `);

    return_data.error = false;
    return_data.data = matches;
    return_data.message = "Recent matches fetched successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching recent matches";
  }

  sendResponse(res, return_data);
}

// Get recent tournaments for admin
export const getRecentTournaments = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    let tournamentsObj = new dbTournaments();
    tournamentsObj.orderBy = "created_at DESC";
    tournamentsObj.rpp = 10;
    
    const tournaments = await tournamentsObj.select(`
      id,
      title,
      type,
      start_date,
      end_date,
      status,
      total_teams
    `);

    return_data.error = false;
    return_data.data = tournaments;
    return_data.message = "Recent tournaments fetched successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching recent tournaments";
  }

  sendResponse(res, return_data);
}
