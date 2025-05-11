import {NextFunction, Request, Response} from "express";
import {sendResponse} from "../utils/functions";
import {responseWithData, returnWithData, returnWithDataDefault} from "../utils/custom_types";
import Joi from "joi";
import {schemaValidation} from "../utils/validation";
import {dbMatches} from "../models/dbmatches";
import {dbBallByBallData} from "../models/dbBallByBallData";
import {dbMatchScorecards} from "../models/dbmatchscorecards";

export const listMatchesValidation = (req: Request, res: Response, next: NextFunction) => {
  //console.log("Validating List Matches");
  const schema = Joi.object({
    series_id: Joi.number().greater(0).allow(0).default(0),
    organizer_id: Joi.number().greater(0).allow(0).default(0),
  }).unknown(true);

  const {error} = schemaValidation(schema, req.body);

  //console.log("Validation Error: ", error);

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

export const listMatches = async (req: Request, res: Response) => {
  //console.log("List Matches Req: ", req.body);
  let return_data: returnWithData = {...returnWithDataDefault};

  let matchesObj = new dbMatches();
  let matchesList: returnWithData = await matchesObj.listMatches(req.body.series_id, req.body.organizer_id);

  if (matchesList.error) {
    sendResponse(res, return_data);
  }

  return_data.error = false;
  return_data.message = matchesList.message;
  return_data.data = matchesList.data;
  sendResponse(res, return_data);
}

export const listLiveMatches = async (req: Request, res: Response) => {
  let return_data: returnWithData = {...returnWithDataDefault};

  const status = req.query.status as string;

  let matchesObj = new dbMatches();
  let matchesList: returnWithData = await matchesObj.listMatchesByStatus(status);


  if (matchesList.error) {
    return_data = { ...matchesList};
    sendResponse(res, return_data);
    return false;
  }

  return_data.error = false;
  return_data.message = matchesList.message;
  return_data.data = matchesList.data;
  sendResponse(res, return_data);
}

export const fetchMatchDetailsSchema = (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    match_id: Joi.number().greater(0).required(),
  }).unknown(true);

  const {error} = schemaValidation(schema, req.body);

  //console.log("Validation Error: ", error);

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

export const fetchMatchCommentary = async (req: Request, res: Response) => {
  //console.log("List Matches Req: ", req.body);
  let return_data: returnWithData = {...returnWithDataDefault};

  let match_id: number = Number(req.params.matchId);

  let ballByBallDataObj = new dbBallByBallData();
  let commentaryData: returnWithData = await ballByBallDataObj.fetchFormattedCommentary(match_id);

  if (commentaryData.error) {
    sendResponse(res, return_data);
  }

  return_data.error = false;
  return_data.message = commentaryData.message;
  return_data.data = commentaryData.data;
  sendResponse(res, return_data);
}

export const fetchMatchHighlights = async (req: Request, res: Response) => {
  //console.log("List Matches Req: ", req.body);
  let return_data: returnWithData = {...returnWithDataDefault};

  let ballByBallDataObj = new dbBallByBallData();
  let highlightsData: returnWithData = await ballByBallDataObj.fetchMatchHighlights(req.body.match_id);

  if (highlightsData.error) {
    sendResponse(res, return_data);
  }

  return_data.error = false;
  return_data.message = highlightsData.message;
  return_data.data = highlightsData.data;
  sendResponse(res, return_data);
}

export const fetchMatchOvers = async (req: Request, res: Response) => {
  //console.log("List Matches Req: ", req.body);
  let return_data: returnWithData = {...returnWithDataDefault};

  let ballByBallDataObj = new dbBallByBallData();
  let highlightsData: returnWithData = await ballByBallDataObj.fetchMatchOvers(req.body.match_id);

  if (highlightsData.error) {
    sendResponse(res, return_data);
  }

  return_data.error = false;
  return_data.message = highlightsData.message;
  return_data.data = highlightsData.data;
  sendResponse(res, return_data);
}

export const fetchMatchScorecard = async (req: Request, res: Response) => {
  //console.log("List Matches Req: ", req.body);
  let return_data: returnWithData = {...returnWithDataDefault};

  let match_scorecardsObj = new dbMatchScorecards();
  let scorecard_data: returnWithData = await match_scorecardsObj.fetchMatchScorecard(req.body.match_id);

  if (scorecard_data.error) {
    sendResponse(res, return_data);
  }

  return_data.error = false;
  return_data.message = scorecard_data.message;
  return_data.data = scorecard_data.data;
  sendResponse(res, return_data);
}

export const addTournamentMatchFixtureSchema = (req: Request, res: Response, next: NextFunction) => {
  req.body.fixture_data = JSON.parse(req.body.fixture_data);

  const schema = Joi.object({
    series_id: Joi.number().greater(0).allow(0).default(0),
    organizer_id: Joi.number().greater(0).allow(0).default(0),
    fixture_data: Joi.array().items(
      Joi.object({
        match_format: Joi.string().required(),
        overs: Joi.number().integer().greater(0),
        selected_teams: Joi.array().items(Joi.number()),
        match_datetime: Joi.string().required(),
      }).unknown(true)
    )
  }).unknown(true);


  const {error} = schemaValidation(schema, req.body);

  //console.log("Validation Error: ", error);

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

export const addTournamentMatchFixture = async (req: Request, res: Response) => {
  //console.log("List Matches Req: ", req.body);
  let return_data: returnWithData = {...returnWithDataDefault};

  let matchesObj = new dbMatches();
  let addMatchResult = await matchesObj.saveTournamentMatchesFixture(req.body.tournament_id, req.body.organizer_id, req.body.fixture_data);

  return_data.error = false;
  return_data.message = addMatchResult.message;
  return_data.data = addMatchResult.data;
  sendResponse(res, return_data);
}

export const addBallByBallDataSchema = async (req: Request, res: Response, next: NextFunction) => {

  let ball_data = JSON.parse(req.body.ball_data);
  req.body.ball_data = ball_data;


  const schema = Joi.object({
    organizer_id: Joi.number().greater(0).required(),
    match_id: Joi.number().greater(0).required(),
    tournament_id: Joi.number().greater(0).required(),
    ball_data: Joi.object({
      batter_id: Joi.number().integer().greater(0).required(),
      nonstriker_id: Joi.number().integer().greater(0).required(),
      over: Joi.number().integer().greater(0),
      ball_number: Joi.number().integer().greater(0).required(),
      bowler_id: Joi.number().integer().greater(0).required(),
      runs: Joi.number().integer().required(),
      extra_type: Joi.string().required(),
      extra_runs: Joi.number().integer().allow(0).required(),
      delivery_type: Joi.string().required(),
      shot_type: Joi.string().required(),
      fielder_id: Joi.number().integer().greater(0).required(),
      wicket: Joi.boolean().default(false).required(),
      bowl_speed: Joi.string().allow("").required(),
      four: Joi.boolean().default(false).required(),
      six: Joi.boolean().default(false).required(),
      is_over_completed: Joi.alternatives().conditional('ball_number', {
        is: 6,
        then: Joi.boolean().required(), // If sr_no is 6, abc can be true or false
        otherwise: Joi.boolean().default(false).allow(null) // Otherwise, default false or allow null
      })
    }).unknown(true)
  }).unknown(true);


  const {error} = schemaValidation(schema, req.body);

  //console.log("Validation Error: ", error);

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

export const addBallByBallData = async (req: Request, res: Response) => {
  let return_data: returnWithData = {...returnWithDataDefault};

  let matchesObj = new dbMatches();
  let result: any = await matchesObj.addBallByBallDataRedis(req.body.organizer_id, req.body.tournament_id, req.body.match_id, req.body.ball_data);

  sendResponse(res, result);
  return return_data;
}

export const liveMatchDetails = async (req: Request, res: Response) => {
  console.log('liveMatchDetails: ');
  let return_data: returnWithData = {...returnWithDataDefault};
  let match_id: number = Number(req.body.match_id);
  let matchesObj = new dbMatches();
  let result: any = await matchesObj.liveMatchDetails(match_id);

  sendResponse(res, result);
  return return_data;
}

export const fetchMatchById = async (req: Request, res: Response) => {
  let return_data: returnWithData = {...returnWithDataDefault};
  let match_id: number = Number(req.params.matchId);
  let matchesObj = new dbMatches();
  let result: any = await matchesObj.fetchMatchById(match_id);

  sendResponse(res, result);
  return return_data;
}

export const fetchScorecard = async (req: Request, res: Response) => {

  console.log("Fetching Scorecard");

  let return_data: returnWithData = { ...returnWithDataDefault };
  let match_id: number = Number(req.params.matchId);

  let matchesObj = new dbMatches();
  let result: any = await matchesObj.fetchScorecard(match_id);

  sendResponse(res, result);
  return return_data;
}

export const fetchPartnerships = async (req: Request, res: Response) => {
  let return_data: returnWithData = { ...returnWithDataDefault };

  let match_id: number = Number(req.params.matchId);

  console.log("Fetching Partnerships for Match ID: ", match_id);

  if (!match_id) {
    return_data.error = true;
    return_data.message = "Match ID is required";
    sendResponse(res, return_data);
    return;
  }

  let matchesObj = new dbMatches();
  let result: any = await matchesObj.fetchPartnerships(match_id);

  sendResponse(res, result);
  return return_data;
};