import * as express from "express";
import {
  fetchOrganizersTournamentsList,
  fetchOrganizersTournamentsListSchema,
  fetchTeamsList,
  fetchTeamsListSchema
} from "../../controllers/organizers";

const router = express.Router();

router.post("/teams_list", fetchTeamsListSchema, fetchTeamsList);
router.post("/tournaments/list", fetchOrganizersTournamentsListSchema, fetchOrganizersTournamentsList);


module.exports = router;
