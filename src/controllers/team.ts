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
