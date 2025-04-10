import {db} from "../models/db";
import {NextFunction, Response, Request, Router} from "express";
import Joi from "joi";
import {schemaValidation} from "../utils/validation";
import {responseWithData} from "../utils/custom_types";
import {sendResponse} from "../utils/functions";

const auth = require("./routes/auth");
const players = require("./routes/players");
const match = require("./routes/match");
const tournaments = require("./routes/tournaments");
const organizers = require("./routes/organizers");
const team = require("./routes/team");

const router = Router();


//Validate Basic details
router.use(checkRequiredDetails);

const openAPIs: string[] = [
  '/auth/login',
  '/auth/signup',
  '/match/list',
  '/match/list/status',
  "/match/commentary",
  "/match/scorecard",
  "/match/highlights",
  "/match/overs",
  "/match/live"
];

async function checkRequiredDetails(req: Request, res: Response, next: NextFunction) {
  // console.log("Request: ", req.session);
  //Allow Open Access APIs
  if (openAPIs.includes(req.url)) {
    next();
  } else {
    const schema = Joi.object({
      player_id: Joi.number().greater(0).required(),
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
}


router.use("/auth", auth);
router.use("/players", players);
router.use("/match", match);
router.use("/tournaments", tournaments);
router.use("/organizers", organizers);
router.use("/team", team);

module.exports = router;
