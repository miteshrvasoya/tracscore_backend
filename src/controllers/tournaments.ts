import {NextFunction, Request, Response} from "express";
import Joi from "joi";
import {schemaValidation} from "../utils/validation";
import {responseWithData, returnWithDataDefault} from "../utils/custom_types";
import {sendResponse} from "../utils/functions";
import {dbPlayers} from "../models/dbplayers";
import {dbTournaments} from "../models/dbtournaments";
import {dbTournamentTeams} from "../models/dbtournamentteams";

export const addTournamentSchema = async (req: Request, res: Response, next: NextFunction) => {

  const schema = Joi.object({
    tournament_title : Joi.string().trim().required(),
    start_date: Joi.string().trim().required(),
    end_date: Joi.string().trim().required(),
    location: Joi.string().trim().default("").allow(""),
    win_points: Joi.number().integer().min(1).required(),
    super_over_on_tie: Joi.boolean().default(false)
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

export const addTournament = async (req: Request, res: Response) => {
  let tournamentObj = new dbTournaments();
  let result: responseWithData = await tournamentObj.addTournament(req.body);

  sendResponse(res, result);
}

export const fetchTournamentTeamsSchema = async (req: Request, res: Response, next: NextFunction) => {

  const schema = Joi.object({
    tournament_id: Joi.number().integer().greater(0).required(),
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

export const fetchTournamentTeams = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  let tournament_teamsObj = new dbTournamentTeams();
  let tournament_teams_list: any = await tournament_teamsObj.fetchTournamentTeamsList([req.body.tournament_id]);


  return_data.error = false;
  return_data.data = tournament_teams_list;
  return_data.message = "Tournament Teams Fetched Successfully";
  sendResponse(res, return_data);
}

export const listTournaments = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  const status:any = req.query.status;
  console.log('req.params: ', req.query);

  if (!status) {
    return_data.error = true;
    return_data.message = "Status parameter is required";
    sendResponse(res, return_data);
    return;
  }

  let tournamentObj = new dbTournaments();
  let tournamentsList: any = await tournamentObj.fetchTournamentsByStatus(status);

  console.log("Tournaments List: ", tournamentsList);

  return_data.error = false;
  return_data.data = tournamentsList.data;
  return_data.message = "Tournaments Fetched Successfully";
  sendResponse(res, return_data);
};