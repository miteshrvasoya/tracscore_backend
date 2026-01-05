import * as express from "express";
import {
  getPlayerProfile,
  listPlayers,
  listPlayersSchema,
  topBatters,
  topBattersSchema,
  updatePlayingDetails,
  updatePlayingDetailsSchema,
  getPlayerById,
  getPlayerStatsById,
  getPlayerMatchesById,
  searchPlayerByQuery,
  createTemporaryPlayerController,
  createTemporaryPlayerSchema,
  updatePlayerById,
  updatePlayerSchema,
  deletePlayerById
} from "../../controllers/players";

const router = express.Router();

router.post("/profile/playing-details", updatePlayingDetailsSchema, updatePlayingDetails);
router.get("/list", listPlayersSchema, listPlayers);
router.get("/top", topBattersSchema, topBatters);
router.get("/search", searchPlayerByQuery);
router.post("/temporary", createTemporaryPlayerSchema, createTemporaryPlayerController);
router.get("/:playerId", getPlayerById);
router.post('/:playerId/profile', getPlayerProfile);
router.get("/:playerId/stats", getPlayerStatsById);
router.get("/:playerId/matches", getPlayerMatchesById);
router.put("/:playerId", updatePlayerSchema, updatePlayerById);
router.delete("/:playerId", deletePlayerById);


module.exports = router;
