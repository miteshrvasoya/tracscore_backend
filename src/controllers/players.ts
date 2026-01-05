import {NextFunction, Request, Response} from "express";
import {dbPlayers} from "../models/dbplayers";
import Joi from "joi";
import {schemaValidation} from "../utils/validation";
import {responseWithData, returnWithDataDefault} from "../utils/custom_types";
import {sendResponse} from "../utils/functions";
import {dbTeams} from "../models/dbteams";

export const listPlayersSchema = async (req: Request, res: Response, next: NextFunction) => {
  //console.log("listPlayersSchema");
  next();
}

export const listPlayers = async (req: Request, res: Response) => {
  //console.log("Listing Players");
  const playersObj = new dbPlayers();
  let players = await playersObj.selectAllPlayers();
  res.json(players);
}

export const topBattersSchema = async (req: Request, res: Response, next: NextFunction) => {
  //console.log("listPlayersSchema");
  next();
}

export const topBatters = async (req: Request, res: Response) => {
  //console.log("Listing Top Batters");

  const playersObj = new dbPlayers();
  let players = await playersObj.topBatters();
  res.json(players);
}

export const updatePlayingDetailsSchema = async (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    batting_hand : Joi.string().required(),
    batting_order : Joi.string().required(),
    batting_approach : Joi.string().required(),
    bowling_hand : Joi.string().required(),
    bowling_style : Joi.string().required(),
    field_position : Joi.string().required(),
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

export const updatePlayingDetails = async (req: Request, res: Response) => {
  let playersObj = new dbPlayers();
  let result: responseWithData = await playersObj.updatePlayingDetails(req.body);


  sendResponse(res, result);
}

export const getPlayerProfile = async (req: Request, res: Response) => {
  const { playerId } = req.params;
  let playersObj = new dbPlayers();
  let result: responseWithData = await playersObj.getPlayerProfile(Number(playerId));

  sendResponse(res, result);
}

// Get player by ID (GET method)
export const getPlayerById = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { playerId } = req.params;
    let playersObj = new dbPlayers();
    const player = await playersObj.selectPlayerById(Number(playerId));

    if (!player) {
      return_data.error = true;
      return_data.message = "Player not found";
    } else {
      return_data.error = false;
      return_data.data = player;
      return_data.message = "Player fetched successfully";
    }
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching player";
  }

  sendResponse(res, return_data);
}

// Get player stats by ID
export const getPlayerStatsById = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { playerId } = req.params;
    let playersObj = new dbPlayers();
    const stats = await playersObj.getPlayerStats(Number(playerId));

    return_data.error = false;
    return_data.data = stats;
    return_data.message = "Player stats fetched successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching player stats";
  }

  sendResponse(res, return_data);
}

// Get player matches by ID
export const getPlayerMatchesById = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { playerId } = req.params;
    let playersObj = new dbPlayers();
    const matches = await playersObj.getPlayerMatches(Number(playerId));

    return_data.error = false;
    return_data.data = matches;
    return_data.message = "Player matches fetched successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching player matches";
  }

  sendResponse(res, return_data);
}

// Search player by query (mobile or name)
export const searchPlayerByQuery = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { mobile, name } = req.query;
    const searchTerm = (mobile || name || '') as string;

    if (!searchTerm) {
      return_data.error = true;
      return_data.message = "Search term (mobile or name) is required";
      sendResponse(res, return_data);
      return;
    }

    let playersObj = new dbPlayers();
    const players = await playersObj.searchPlayer(searchTerm);

    return_data.error = false;
    return_data.data = players;
    return_data.message = "Players search completed successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error searching players";
  }

  sendResponse(res, return_data);
}

// Create temporary player schema
export const createTemporaryPlayerSchema = async (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    first_name: Joi.string().optional(),
    name: Joi.string().optional(),
    last_name: Joi.string().optional(),
    mobile: Joi.string().required(),
    email: Joi.string().email().optional(),
    batting_hand: Joi.string().optional(),
    bowling_hand: Joi.string().optional(),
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

// Create temporary player
export const createTemporaryPlayerController = async (req: Request, res: Response) => {
  let playersObj = new dbPlayers();
  let result: responseWithData = await playersObj.createTemporaryPlayer(req.body);

  sendResponse(res, result);
}

// Update player schema
export const updatePlayerSchema = async (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    first_name: Joi.string().optional(),
    last_name: Joi.string().optional(),
    email: Joi.string().email().optional(),
    mobile: Joi.string().optional(),
    date_of_birth: Joi.date().optional(),
    batting_hand: Joi.string().optional(),
    batting_order: Joi.string().optional(),
    batting_approach: Joi.string().optional(),
    bowling_hand: Joi.string().optional(),
    bowling_style: Joi.string().optional(),
    field_position: Joi.string().optional(),
    profile_picture: Joi.string().optional(),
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

// Update player
export const updatePlayerById = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { playerId } = req.params;
    let playersObj = new dbPlayers();
    await playersObj.updatePlayer(Number(playerId), req.body);

    return_data.error = false;
    return_data.message = "Player updated successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error updating player";
  }

  sendResponse(res, return_data);
}

// Delete player
export const deletePlayerById = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { playerId } = req.params;
    let playersObj = new dbPlayers();
    await playersObj.deletePlayer(Number(playerId));

    return_data.error = false;
    return_data.message = "Player deleted successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error deleting player";
  }

  sendResponse(res, return_data);
}
