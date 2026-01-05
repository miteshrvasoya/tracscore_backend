import express from "express";
import {
  addNewTeam,
  addNewTeamSchema,
  listTeams,
  getTeamById,
  updateTeam,
  updateTeamSchema,
  deleteTeam,
  getTeamPlayers,
  getTeamMatches,
  getTeamTournaments
} from "../../controllers/team";

const router = express.Router();

router.get("/", listTeams);
router.get("/:teamId", getTeamById);
router.post("/add", addNewTeamSchema, addNewTeam);
router.put("/:teamId", updateTeamSchema, updateTeam);
router.delete("/:teamId", deleteTeam);
router.get("/:teamId/players", getTeamPlayers);
router.get("/:teamId/matches", getTeamMatches);
router.get("/:teamId/tournaments", getTeamTournaments);

module.exports = router;
