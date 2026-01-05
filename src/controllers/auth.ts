import {NextFunction, Request, Response} from "express";
import Joi from "joi";
import {schemaValidation} from "../utils/validation";
import {sendResponse} from "../utils/functions";
import {responseWithData} from "../utils/custom_types";
import {dbPlayers} from "../models/dbplayers";

export const loginSchema = async (req: Request, res: Response, next: NextFunction) => {
  console.log("Login Schema");
  const schema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).required()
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

export const login = async (req: any, res: Response) => {
  // console.log("---- Login Function ----");
  let authObj = new dbPlayers();
  let result: responseWithData = await authObj.userLogin(req.body.email, req.body.password);

  // console.log("result : ", result);
  if (result && !result.error) {
    // req.session.user_data = {player_id: result.data[0].id};
  }

  sendResponse(res, result)
}

export const signupSchema = async (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    first_name: Joi.string().max(20).required(),
    last_name: Joi.string().max(20).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(8).required(),
    mobile: Joi.string(),
    role: Joi.string()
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

export const signup = async (req: Request, res: Response) => {
  let authObj = new dbPlayers();
  let result: responseWithData = await authObj.userSignup(req.body.first_name, req.body.last_name, req.body.email, req.body.password, req.body.mobile);

  sendResponse(res, result);
}

