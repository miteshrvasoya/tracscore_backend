import express from "express";
import {
  addTournament,
  addTournamentSchema,
  fetchTournamentTeams,
  fetchTournamentTeamsSchema,
  listTournaments,
  getTournamentById,
  updateTournament,
  updateTournamentSchema,
  deleteTournament,
  getTournamentMatchesList,
  getTournamentTeamsDetailedList,
  getTournamentStandingsTable
} from "../../controllers/tournaments";

const router = express.Router();

router.use("/add", addTournamentSchema, addTournament);
router.use("/teams_list", fetchTournamentTeamsSchema, fetchTournamentTeams);
router.use("/list", listTournaments);
router.get("/:tournamentId", getTournamentById);
router.put("/:tournamentId", updateTournamentSchema, updateTournament);
router.delete("/:tournamentId", deleteTournament);
router.get("/:tournamentId/matches", getTournamentMatchesList);
router.get("/:tournamentId/teams", getTournamentTeamsDetailedList);
router.get("/:tournamentId/standings", getTournamentStandingsTable);

module.exports = router;
