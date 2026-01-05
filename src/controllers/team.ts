import {NextFunction, Request, Response} from "express";
import Joi from "joi";
import {schemaValidation} from "../utils/validation";
import {responseWithData, returnWithDataDefault} from "../utils/custom_types";
import {sendResponse} from "../utils/functions";
import {dbTournamentTeams} from "../models/dbtournamentteams";
import {dbTeams} from "../models/dbteams";

export const addNewTeamSchema = async (req: Request, res: Response, next: NextFunction) => {

  const schema = Joi.object({
    organizer_id: Joi.number().integer().greater(0).required(),
    team_full_name: Joi.string().required(),
    team_short_name: Joi.string().required(),
    foundation_year: Joi.number().integer().greater(0).default(1970),
  }).unknown(true);

  const {error} = schemaValidation(schema, req.body);

  if (error) {
    let result : responseWithData = {
      error : true,
      message : error.message,
      data : []
    }
    sendResponse(res, result);
    return;
  }

  next();
}

export const addNewTeam = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  let teamsObj = new dbTeams();
  let insert_result = await teamsObj.addNewTeams([req.body]);

  return_data.error = false;
  return_data.data = [];
  return_data.message = "New Team Added Successfully";
  sendResponse(res, return_data);
}

// List all teams with optional filters
export const listTeams = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const filters = req.query;
    let teamsObj = new dbTeams();
    const teams = await teamsObj.selectAllTeams(filters);

    return_data.error = false;
    return_data.data = teams;
    return_data.message = "Teams fetched successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching teams";
  }

  sendResponse(res, return_data);
}

// Get team by ID
export const getTeamById = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { teamId } = req.params;
    let teamsObj = new dbTeams();
    const team = await teamsObj.selectTeamById(Number(teamId));

    if (!team) {
      return_data.error = true;
      return_data.message = "Team not found";
    } else {
      return_data.error = false;
      return_data.data = team;
      return_data.message = "Team fetched successfully";
    }
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching team";
  }

  sendResponse(res, return_data);
}

// Update team schema validation
export const updateTeamSchema = async (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    full_name: Joi.string().optional(),
    short_name: Joi.string().optional(),
    logo_url: Joi.string().optional(),
    founded_year: Joi.number().integer().optional(),
    team_captain: Joi.string().optional(),
    type: Joi.string().optional(),
    country: Joi.string().optional(),
    home_ground: Joi.string().optional(),
    description: Joi.string().optional(),
    colors: Joi.string().optional(),
  }).unknown(true);

  const {error} = schemaValidation(schema, req.body);

  if (error) {
    let result : responseWithData = {
      error : true,
      message : error.message,
      data : []
    }
    sendResponse(res, result);
    return;
  }

  next();
}

// Update team
export const updateTeam = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { teamId } = req.params;
    let teamsObj = new dbTeams();
    await teamsObj.updateTeam(Number(teamId), req.body);

    return_data.error = false;
    return_data.message = "Team updated successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error updating team";
  }

  sendResponse(res, return_data);
}

// Delete team
export const deleteTeam = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { teamId } = req.params;
    let teamsObj = new dbTeams();
    await teamsObj.deleteTeam(Number(teamId));

    return_data.error = false;
    return_data.message = "Team deleted successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error deleting team";
  }

  sendResponse(res, return_data);
}

// Get team players
export const getTeamPlayers = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { teamId } = req.params;
    let teamsObj = new dbTeams();
    const players = await teamsObj.getTeamPlayers(Number(teamId));

    return_data.error = false;
    return_data.data = players;
    return_data.message = "Team players fetched successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching team players";
  }

  sendResponse(res, return_data);
}

// Get team matches
export const getTeamMatches = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { teamId } = req.params;
    let teamsObj = new dbTeams();
    const matches = await teamsObj.getTeamMatches(Number(teamId));

    return_data.error = false;
    return_data.data = matches;
    return_data.message = "Team matches fetched successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching team matches";
  }

  sendResponse(res, return_data);
}

// Get team tournaments
export const getTeamTournaments = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { teamId } = req.params;
    let teamsObj = new dbTeams();
    const tournaments = await teamsObj.getTeamTournaments(Number(teamId));

    return_data.error = false;
    return_data.data = tournaments;
    return_data.message = "Team tournaments fetched successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching team tournaments";
  }

  sendResponse(res, return_data);
}
