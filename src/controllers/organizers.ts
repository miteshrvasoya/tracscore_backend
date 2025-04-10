import {NextFunction, Request, Response} from "express";
import Joi from "joi";
import {schemaValidation} from "../utils/validation";
import {responseWithData, returnWithDataDefault} from "../utils/custom_types";
import {sendResponse} from "../utils/functions";
import {dbTeams} from "../models/dbteams";
import {dbTournaments} from "../models/dbtournaments";

export const fetchTeamsListSchema = async (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    organizer_id: Joi.number().integer().required(),
  }).unknown(true);

  const {error} = schemaValidation(schema, req.body);

  if (error) {
    let result: responseWithData = {
      error: true,
      message: error.message,
      data: []
    }
    sendResponse(res, result);
    return;
  }

  next();
}

export const fetchTeamsList = async (req: Request, res: Response) => {
  console.log("---- Fetching Organizer's Teams List ----");

  let teamsObj = new dbTeams();
  let teamsList = await teamsObj.fetchOrganizersTeams(req.body.organizer_id);

  let result: responseWithData = {...returnWithDataDefault};
  result.error = false;
  result.data = teamsList;
  result.message = "Organizers Teams List Fetched Successfully";
  sendResponse(res, result);
  return true;
}

export const fetchOrganizersTournamentsListSchema = async (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    organizer_id: Joi.number().integer().required(),
  }).unknown(true);

  const {error} = schemaValidation(schema, req.body);

  if (error) {
    let result: responseWithData = {
      error: true,
      message: error.message,
      data: []
    }
    sendResponse(res, result);
    return;
  }
  next();
}

export const fetchOrganizersTournamentsList = async (req: Request, res: Response) => {
  console.log("---- Fetching Organizer's Tournaments List ----");

  let tournamentsObj = new dbTournaments();
  let tournaments_list = await tournamentsObj.fetchOrganizersTournaments(req.body.organizer_id);

  let result: responseWithData = {...returnWithDataDefault};
  result.error = false;
  result.data = tournaments_list.data;
  result.message = "Organizers Teams List Fetched Successfully";
  sendResponse(res, result);
  return true;
}
