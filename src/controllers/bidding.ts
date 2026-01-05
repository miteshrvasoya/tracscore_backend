import {NextFunction, Request, Response} from "express";
import Joi from "joi";
import {schemaValidation} from "../utils/validation";
import {responseWithData, returnWithDataDefault} from "../utils/custom_types";
import {sendResponse} from "../utils/functions";
import {dbAuctionPlayers} from "../models/dbauctionplayers";
import {dbAuctionBids} from "../models/dbauctionbids";
import {dbAuctionTeams} from "../models/dbauctionteams";
import {dbAuctionEvents} from "../models/dbauctionevents";
import * as socketService from "../services/socketService";

// Get players in auction
export const getAuctionPlayers = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { auctionId } = req.params;
    const { status } = req.query;
    
    let playersObj = new dbAuctionPlayers();
    const players = await playersObj.getAuctionPlayers(Number(auctionId), status as string);

    return_data.error = false;
    return_data.data = players;
    return_data.message = "Auction players fetched successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching auction players";
  }

  sendResponse(res, return_data);
}

// Nominate player schema
export const nominatePlayerSchema = async (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    auction_player_id: Joi.number().optional(),
    auto: Joi.boolean().optional()
  }).or('auction_player_id', 'auto');

  const {error} = schemaValidation(schema, req.body);

  if (error) {
    let result : responseWithData = {error : true, message : error.message, data : []}
    sendResponse(res, result);
    return;
  }

  next();
}

// Nominate player
export const nominatePlayer = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { auctionId } = req.params;
    let playersObj = new dbAuctionPlayers();
    let eventsObj = new dbAuctionEvents();

    let playerToNominate;

    if (req.body.auto) {
      // Auto-nominate next unsold player
      playerToNominate = await playersObj.getNextUnsoldPlayer(Number(auctionId));
    } else {
      // Nominate specific player
      playerToNominate = await playersObj.getAuctionPlayerById(req.body.auction_player_id);
    }

    if (!playerToNominate) {
      return_data.error = true;
      return_data.message = "No player available for nomination";
      sendResponse(res, return_data);
      return;
    }

    // Nominate the player
    await playersObj.nominatePlayer(playerToNominate.id);

    // Log event
    await eventsObj.logEvent(Number(auctionId), 'PLAYER_NOMINATED', {
      auction_player_id: playerToNominate.id,
      player_name: `${playerToNominate.first_name} ${playerToNominate.last_name}`,
      base_price: playerToNominate.base_price,
      timestamp: new Date().toISOString()
    });

    return_data.error = false;
    return_data.data = playerToNominate;
    return_data.message = "Player nominated successfully";

    // Emit WebSocket event
    socketService.emitPlayerNominated(Number(auctionId), {
      auction_player_id: playerToNominate.id,
      player_name: `${playerToNominate.first_name} ${playerToNominate.last_name}`,
      base_price: playerToNominate.base_price
    });
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error nominating player";
  }

  sendResponse(res, return_data);
}

// Mark player sold
export const markPlayerSold = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { auctionId } = req.params;
    const { auction_player_id, team_id, sold_price } = req.body;

    let playersObj = new dbAuctionPlayers();
    let teamsObj = new dbAuctionTeams();
    let eventsObj = new dbAuctionEvents();

    // Mark player as sold
    await playersObj.markPlayerSold(auction_player_id, team_id, sold_price);

    // Update team purse and slots
    await teamsObj.updateTeamAfterBid(Number(auctionId), team_id, sold_price, false);

    const player = await playersObj.getAuctionPlayerById(auction_player_id);

    // Log event
    await eventsObj.logEvent(Number(auctionId), 'PLAYER_SOLD', {
      auction_player_id,
      player_name: `${player?.first_name} ${player?.last_name}`,
      team_id,
      sold_price,
      timestamp: new Date().toISOString()
    });

    return_data.error = false;
    return_data.message = "Player marked as sold";

    // Emit WebSocket event
    const teamData = await teamsObj.getAuctionTeamById(team_id);
    socketService.emitPlayerSold(Number(auctionId), {
      auction_player_id,
      player_name: `${player?.first_name} ${player?.last_name}`,
      team_id,
      team_name: teamData?.team_name,
      sold_price
    });
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error marking player sold";
  }

  sendResponse(res, return_data);
}

// Mark player unsold
export const markPlayerUnsold = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { auctionId } = req.params;
    const { auction_player_id } = req.body;

    let playersObj = new dbAuctionPlayers();
    let eventsObj = new dbAuctionEvents();

    const player = await playersObj.getAuctionPlayerById(auction_player_id);

    // Mark player as unsold
    await playersObj.markPlayerUnsold(auction_player_id);

    // Log event
    await eventsObj.logEvent(Number(auctionId), 'PLAYER_UNSOLD', {
      auction_player_id,
      player_name: `${player?.first_name} ${player?.last_name}`,
      base_price: player?.base_price,
      timestamp: new Date().toISOString()
    });

    return_data.error = false;
    return_data.message = "Player marked as unsold";

    // Emit WebSocket event
    socketService.emitPlayerUnsold(Number(auctionId), {
      auction_player_id,
      player_name: `${player?.first_name} ${player?.last_name}`,
      base_price: player?.base_price
    });
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error marking player unsold";
  }

  sendResponse(res, return_data);
}

// Place bid schema
export const placeBidSchema = async (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    auction_player_id: Joi.number().required(),
    team_id: Joi.number().required(),
    bid_amount: Joi.number().required(),
    bidder_id: Joi.number().required()
  });

  const {error} = schemaValidation(schema, req.body);

  if (error) {
    let result : responseWithData = {error : true, message : error.message, data : []}
    sendResponse(res, result);
    return;
  }

  next();
}

// Place bid
export const placeBid = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { auctionId } = req.params;
    const { auction_player_id, team_id, bid_amount, bidder_id } = req.body;

    let bidsObj = new dbAuctionBids();
    let playersObj = new dbAuctionPlayers();
    let teamsObj = new dbAuctionTeams();
    let eventsObj = new dbAuctionEvents();

    // Check if team can bid
    const canBid = await teamsObj.canTeamBid(Number(auctionId), team_id, bid_amount);
    
    if (!canBid.canBid) {
      return_data.error = true;
      return_data.message = canBid.reason || "Cannot place bid";
      sendResponse(res, return_data);
      return;
    }

    // Get current player details
    const player = await playersObj.getAuctionPlayerById(auction_player_id);
    
    // Validate bid increment
    const currentBid = player?.current_bid || player?.base_price || 0;
    // TODO: Get min_bid_increment from auction settings
    const minBidIncrement = 500000;
    
    if (bid_amount < currentBid + minBidIncrement) {
      return_data.error = true;
      return_data.message = `Minimum bid must be ₹${(currentBid + minBidIncrement).toLocaleString()}`;
      sendResponse(res, return_data);
      return;
    }

    // Place the bid
    const bidId = await bidsObj.placeBid(Number(auctionId), auction_player_id, team_id, bidder_id, bid_amount);

    // Update player's current bid
    await playersObj.updateCurrentBid(auction_player_id, bid_amount);

    // Log event
    await eventsObj.logEvent(Number(auctionId), 'BID_PLACED', {
      auction_player_id,
      team_id,
      bid_amount,
      bidder_id,
      timestamp: new Date().toISOString()
    });

    return_data.error = false;
    return_data.data = { bid_id: bidId, is_highest: true };
    return_data.message = "Bid placed successfully";

    // Emit WebSocket event
    const teamData = await teamsObj.getAuctionTeamById(team_id);
    const playerName = `${player?.first_name || ''} ${player?.last_name || ''}`;
    socketService.emitBidPlaced(Number(auctionId), {
      auction_player_id,
      team_id,
      team_name: teamData?.team_name,
      bid_amount,
      bidder_id,
      player_name: playerName.trim()
    });
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error placing bid";
  }

  sendResponse(res, return_data);
}

// Get live bids
export const getLiveBids = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { auctionId } = req.params;
    const { auction_player_id } = req.query;

    let bidsObj = new dbAuctionBids();
    
    let bids;
    if (auction_player_id) {
      bids = await bidsObj.getBidsForPlayer(Number(auction_player_id), 10);
    } else {
      bids = await bidsObj.getAuctionBids(Number(auctionId));
    }

    return_data.error = false;
    return_data.data = bids;
    return_data.message = "Bids fetched successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching bids";
  }

  sendResponse(res, return_data);
}

// Get auction results
export const getAuctionResults = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { auctionId } = req.params;

    let teamsObj = new dbAuctionTeams();
    let playersObj = new dbAuctionPlayers();

    const teams = await teamsObj.getAuctionTeams(Number(auctionId));
    const soldPlayers = await playersObj.getAuctionPlayers(Number(auctionId), 'sold');
    const unsoldPlayers = await playersObj.getAuctionPlayers(Number(auctionId), 'unsold');

    // Group sold players by team
    const teamResults = teams.map((team: any) => {
      const teamPlayers = soldPlayers.filter((p: any) => p.sold_to_team_id === team.team_id);
      const purseSpent = teamPlayers.reduce((sum: number, p: any) => sum + Number(p.sold_price || 0), 0);

      return {
        team_id: team.team_id,
        team_name: team.team_name,
        team_logo: team.team_logo,
        purse_spent: purseSpent,
        purse_remaining: team.remaining_purse,
        players_bought: team.players_bought,
        players: teamPlayers
      };
    });

    return_data.error = false;
    return_data.data = {
      teams: teamResults,
      unsold_players: unsoldPlayers
    };
    return_data.message = "Auction results fetched successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching auction results";
  }

  sendResponse(res, return_data);
}
