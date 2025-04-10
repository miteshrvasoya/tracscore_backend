import * as express from "express";
import {
  getPlayerProfile,
  listPlayers,
  listPlayersSchema,
  topBatters,
  topBattersSchema, updatePlayingDetails,
  updatePlayingDetailsSchema
} from "../../controllers/players";

const router = express.Router();

router.post("/profile/playing-details", updatePlayingDetailsSchema, updatePlayingDetails);
router.get("/list", listPlayersSchema, listPlayers);
router.get("/top", topBattersSchema, topBatters);
router.post('/:playerId', getPlayerProfile);


module.exports = router;
