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

const openAPIRegex: RegExp[] = [
  /^\/auth\/login$/,
  /^\/auth\/signup$/,
  /^\/matches\/list$/,
  /^\/matches\/list\/status$/,
  /^\/tournaments\/list\/status$/,
  /^\/matches\/commentary$/,
  /^\/matches\/scorecard$/,
  /^\/matches\/highlights$/,
  /^\/matches\/overs$/,
  /^\/matches\/live$/,
  /^\/matches\/[a-zA-Z0-9_-]+$/, // handles /matches/:matchId
  /^\/matches\/[a-zA-Z0-9_-]+\/scorecard$/, // handles /matches/:matchId/scorecard
  /^\/matches\/[a-zA-Z0-9_-]+\/commentary$/, // handles /matches/:matchId/commentary
  /^\/matches\/[a-zA-Z0-9_-]+\/highlights$/, // handles /matches/:matchId/highlights
  /^\/matches\/[a-zA-Z0-9_-]+\/overs$/, // handles /matches/:matchId/overs
  /^\/matches\/[a-zA-Z0-9_-]+\/partnerships$/, // handles /matches/:matchId/partnerships
  /^\/matches\/[a-zA-Z0-9_-]+\/wagonwheel$/, // handles /matches/:matchId/wagonwheel
];

async function checkRequiredDetails(req: Request | any, res: Response, next: NextFunction) {
  const isOpen = openAPIRegex.some((pattern) => pattern.test(req.path))

  //Allow Open Access APIs
  if (isOpen) {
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
router.use("/matches", match);
router.use("/tournaments", tournaments);
router.use("/organizers", organizers);
router.use("/team", team);

module.exports = router;
