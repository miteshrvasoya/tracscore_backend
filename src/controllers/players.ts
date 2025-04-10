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
