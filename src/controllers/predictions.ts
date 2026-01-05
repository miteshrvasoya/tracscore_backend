import {NextFunction, Request, Response} from "express";
import Joi from "joi";
import {schemaValidation} from "../utils/validation";
import {responseWithData, returnWithDataDefault} from "../utils/custom_types";
import {sendResponse} from "../utils/functions";
import {dbPredictions} from "../models/dbpredictions";

// List all predictions
export const listPredictions = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    let predictionsObj = new dbPredictions();
    const predictions = await predictionsObj.selectAllPredictions();

    return_data.error = false;
    return_data.data = predictions;
    return_data.message = "Predictions fetched successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching predictions";
  }

  sendResponse(res, return_data);
}

// Get prediction by match ID
export const getPredictionByMatchId = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { matchId } = req.params;
    let predictionsObj = new dbPredictions();
    const prediction = await predictionsObj.selectPredictionByMatchId(Number(matchId));

    if (!prediction) {
      return_data.error = true;
      return_data.message = "Prediction not found for this match";
    } else {
      return_data.error = false;
      return_data.data = prediction;
      return_data.message = "Prediction fetched successfully";
    }
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching prediction";
  }

  sendResponse(res, return_data);
}

// Create prediction schema
export const createPredictionSchema = async (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    match_id: Joi.number().required(),
    team1_win_probability: Joi.number().min(0).max(100).optional(),
    team2_win_probability: Joi.number().min(0).max(100).optional(),
    predicted_winner_team_id: Joi.number().optional(),
    prediction_factors: Joi.object().optional(),
  }).unknown(true);

  const {error} = schemaValidation(schema, req.body);

  if (error) {
    let result : responseWithData = {error : true, message : error.message, data : []}
    sendResponse(res, result);
    return;
  }

  next();
}

// Create prediction
export const createPrediction = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    let predictionsObj = new dbPredictions();
    const predictionId = await predictionsObj.createPrediction(req.body);

    return_data.error = false;
    return_data.data = { id: predictionId };
    return_data.message = "Prediction created successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error creating prediction";
  }

  sendResponse(res, return_data);
}

// Update prediction
export const updatePrediction = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { matchId } = req.params;
    let predictionsObj = new dbPredictions();
    await predictionsObj.updatePrediction(Number(matchId), req.body);

    return_data.error = false;
    return_data.message = "Prediction updated successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error updating prediction";
  }

  sendResponse(res, return_data);
}
