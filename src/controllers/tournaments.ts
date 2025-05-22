import {NextFunction, Request, Response} from "express";
import Joi from "joi";
import {schemaValidation} from "../utils/validation";
import {responseWithData, returnWithDataDefault} from "../utils/custom_types";
import {sendResponse} from "../utils/functions";
import {dbPlayers} from "../models/dbplayers";
import {dbTournaments} from "../models/dbtournaments";
import {dbTournamentTeams} from "../models/dbtournamentteams";

export const addTournamentSchema = async (req: Request, res: Response, next: NextFunction) => {
  const teamSchema = Joi.object({
    id: Joi.string().trim().required(),
    name: Joi.string().trim().required(),
    code: Joi.string().trim().required()
  });

  const matchSchema = Joi.object({
    id: Joi.string().trim().required(),
    team1: teamSchema.required(),
    team2: teamSchema.required(),
    date: Joi.string().trim().required(),
    time: Joi.string().trim().required(),
    venue: Joi.object({
      id: Joi.string().trim().required(),
      name: Joi.string().trim().required(),
      location: Joi.string().trim().required()
    }).required(),
    stage: Joi.string().trim().required()
  });

  const schema = Joi.object({
    name: Joi.string().trim().required(),
    type: Joi.string().trim().required(),
    start_date: Joi.string().trim().required(),
    end_date: Joi.string().trim().required(),
    location: Joi.string().trim().allow("").default(""),
    description: Joi.string().allow("").default(""),
    format: Joi.string().trim().required(),
    points_for_win: Joi.alternatives().try(Joi.number().integer(), Joi.string().pattern(/^\d+$/)).required(),
    points_for_draw: Joi.alternatives().try(Joi.number().integer(), Joi.string().pattern(/^\d+$/)).required(),
    points_for_loss: Joi.alternatives().try(Joi.number().integer(), Joi.string().pattern(/^\d+$/)).required(),
    points_for_no_result: Joi.alternatives().try(Joi.number().integer(), Joi.string().pattern(/^\d+$/)).required(),
    teams: Joi.array().items(teamSchema).min(2).required(),
    matches: Joi.array().items(matchSchema).min(1).required(),
    rules: Joi.string().allow("").default(""),
    prizes: Joi.string().allow("").default(""),
    max_teams: Joi.alternatives().try(Joi.number().integer(), Joi.string().pattern(/^\d+$/)).required(),
    registration_open: Joi.boolean().required(),
    public_registration: Joi.boolean().required(),
    require_approval: Joi.boolean().required(),
    matches_per_day: Joi.alternatives().try(Joi.number().integer(), Joi.string().pattern(/^\d+$/)).required(),
    rest_days: Joi.alternatives().try(Joi.number().integer(), Joi.string().pattern(/^\d+$/)).required(),
    status: Joi.string().trim().required(),
    organizer_name: Joi.string().allow("").default(""),
    user_id: Joi.string().allow("").default(""),
    other_data: Joi.any().allow(null)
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