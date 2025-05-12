import express from "express";
import {
  addTournament,
  addTournamentSchema,
  fetchTournamentTeams,
  fetchTournamentTeamsSchema,
  listTournaments
} from "../../controllers/tournaments";

const router = express.Router();

router.use("/add", addTournamentSchema, addTournament);
router.use("/teams_list", fetchTournamentTeamsSchema, fetchTournamentTeams);
router.use("/list", listTournaments);

module.exports = router;
