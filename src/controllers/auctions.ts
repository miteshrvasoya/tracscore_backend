import {NextFunction, Request, Response} from "express";
import Joi from "joi";
import {schemaValidation} from "../utils/validation";
import {responseWithData, returnWithDataDefault} from "../utils/custom_types";
import {sendResponse} from "../utils/functions";
import {dbAuctions} from "../models/dbauctions";
import {dbAuctionTeams} from "../models/dbauctionteams";
import {dbAuctionPlayers} from "../models/dbauctionplayers";
import {dbAuctionEvents} from "../models/dbauctionevents";
import * as socketService from "../services/socketService";

// List auctions
export const listAuctions = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const filters = req.query;
    let auctionsObj = new dbAuctions();
    const auctions = await auctionsObj.selectAllAuctions(filters);

    return_data.error = false;
    return_data.data = auctions;
    return_data.message = "Auctions fetched successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching auctions";
  }

  sendResponse(res, return_data);
}

// Get auction details
export const getAuctionById = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { auctionId } = req.params;
    let auctionsObj = new dbAuctions();
    let teamsObj = new dbAuctionTeams();
    let playersObj = new dbAuctionPlayers();

    const auction = await auctionsObj.selectAuctionById(Number(auctionId));
    
    if (!auction) {
      return_data.error = true;
      return_data.message = "Auction not found";
      sendResponse(res, return_data);
      return;
    }

    const teams = await teamsObj.getAuctionTeams(Number(auctionId));
    const players = await playersObj.getAuctionPlayers(Number(auctionId));
    const currentPlayer = await auctionsObj.getCurrentPlayer(Number(auctionId));

    return_data.error = false;
    return_data.data = {
      auction,
      teams,
      players,
      current_player: currentPlayer
    };
    return_data.message = "Auction details fetched successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching auction details";
  }

  sendResponse(res, return_data);
}

// Create auction schema
export const createAuctionSchema = async (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    auction_name: Joi.string().required(),
    tournament_id: Joi.number().required(),
    auction_type: Joi.string().valid('open', 'closed').optional(),
    start_time: Joi.string().optional(),
    base_purse_per_team: Joi.number().required(),
    min_bid_increment: Joi.number().optional(),
    max_players_per_team: Joi.number().optional(),
    max_overseas_players: Joi.number().optional(),
    team_ids: Joi.array().items(Joi.number()).min(2).required(),
    players: Joi.array().items(Joi.object({
      player_id: Joi.number().required(),
      base_price: Joi.number().required()
    })).min(1).required(),
    created_by: Joi.number().optional(),
    player_id: Joi.number().optional(),
    user_id: Joi.number().optional()
  }).unknown(true);

  const {error} = schemaValidation(schema, req.body);

  if (error) {
    let result : responseWithData = {error : true, message : error.message, data : []}
    sendResponse(res, result);
    return;
  }

  next();
}

// Create auction
export const createAuction = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    let auctionsObj = new dbAuctions();
    let teamsObj = new dbAuctionTeams();
    let playersObj = new dbAuctionPlayers();
    let eventsObj = new dbAuctionEvents();

    // Get created_by from either created_by, player_id, or user_id
    const created_by = req.body.created_by || req.body.player_id || req.body.user_id;

    if (!created_by) {
      return_data.error = true;
      return_data.message = "User identifier (created_by/player_id/user_id) is required";
      sendResponse(res, return_data);
      return;
    }

    // Ensure created_by is set in the request body
    req.body.created_by = created_by;

    // Create auction
    const auctionId = await auctionsObj.createAuction(req.body);

    if (!auctionId) {
      return_data.error = true;
      return_data.message = "Failed to create auction";
      sendResponse(res, return_data);
      return;
    }

    // Add teams to auction
    await teamsObj.addTeamsToAuction(
      auctionId,
      req.body.team_ids,
      req.body.base_purse_per_team,
      req.body.max_players_per_team || 25,
      req.body.max_overseas_players || 8
    );

    // Add players to auction
    await playersObj.addPlayersToAuction(auctionId, req.body.players);

    // Log event
    await eventsObj.logEvent(auctionId, 'AUCTION_CREATED', {
      auction_name: req.body.auction_name,
      teams_count: req.body.team_ids.length,
      players_count: req.body.players.length,
      created_by: created_by
    });

    return_data.error = false;
    return_data.data = { auction_id: auctionId };
    return_data.message = "Auction created successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error creating auction";
  }

  sendResponse(res, return_data);
}

// Start auction
export const startAuction = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { auctionId } = req.params;
    let auctionsObj = new dbAuctions();
    let eventsObj = new dbAuctionEvents();

    await auctionsObj.updateAuctionStatus(Number(auctionId), 'live');
    
    // Log event
    await eventsObj.logEvent(Number(auctionId), 'AUCTION_STARTED', {
      timestamp: new Date().toISOString()
    });

    return_data.error = false;
    return_data.data = { status: 'live' };
    return_data.message = "Auction started successfully";

    // Emit WebSocket event
    socketService.emitAuctionStarted(Number(auctionId), {});
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error starting auction";
  }

  sendResponse(res, return_data);
}

// Pause auction
export const pauseAuction = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { auctionId } = req.params;
    let auctionsObj = new dbAuctions();
    let eventsObj = new dbAuctionEvents();

    await auctionsObj.updateAuctionStatus(Number(auctionId), 'paused');
    
    // Log event
    await eventsObj.logEvent(Number(auctionId), 'AUCTION_PAUSED', {
      timestamp: new Date().toISOString()
    });

    return_data.error = false;
    return_data.data = { status: 'paused' };
    return_data.message = "Auction paused successfully";

    // Emit WebSocket event
    socketService.emitAuctionPaused(Number(auctionId), {});
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error pausing auction";
  }

  sendResponse(res, return_data);
}

// Resume auction
export const resumeAuction = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { auctionId } = req.params;
    let auctionsObj = new dbAuctions();
    let eventsObj = new dbAuctionEvents();

    await auctionsObj.updateAuctionStatus(Number(auctionId), 'live');
    
    // Log event
    await eventsObj.logEvent(Number(auctionId), 'AUCTION_RESUMED', {
      timestamp: new Date().toISOString()
    });

    return_data.error = false;
    return_data.data = { status: 'live' };
    return_data.message = "Auction resumed successfully";

    // Emit WebSocket event
    socketService.emitAuctionResumed(Number(auctionId), {});
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error resuming auction";
  }

  sendResponse(res, return_data);
}

// End auction
export const endAuction = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { auctionId } = req.params;
    let auctionsObj = new dbAuctions();
    let eventsObj = new dbAuctionEvents();

    await auctionsObj.updateAuctionStatus(Number(auctionId), 'completed');
    
    // Log event
    await eventsObj.logEvent(Number(auctionId), 'AUCTION_ENDED', {
      timestamp: new Date().toISOString()
    });

    return_data.error = false;
    return_data.data = { status: 'completed' };
    return_data.message = "Auction ended successfully";

    // Emit WebSocket event
    socketService.emitAuctionEnded(Number(auctionId), {});
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error ending auction";
  }

  sendResponse(res, return_data);
}

// Update auction
export const updateAuction = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { auctionId } = req.params;
    let auctionsObj = new dbAuctions();
    
    await auctionsObj.updateAuction(Number(auctionId), req.body);

    return_data.error = false;
    return_data.message = "Auction updated successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error updating auction";
  }

  sendResponse(res, return_data);
}

// Delete auction
export const deleteAuction = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { auctionId } = req.params;
    let auctionsObj = new dbAuctions();
    
    await auctionsObj.deleteAuction(Number(auctionId));

    return_data.error = false;
    return_data.message = "Auction deleted successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error deleting auction";
  }

  sendResponse(res, return_data);
}
