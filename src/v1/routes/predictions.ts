import express from "express";
import {
  listPredictions,
  getPredictionByMatchId,
  createPrediction,
  createPredictionSchema,
  updatePrediction
} from "../../controllers/predictions";

const router = express.Router();

router.get("/", listPredictions);
router.get("/:matchId", getPredictionByMatchId);
router.post("/", createPredictionSchema, createPrediction);
router.put("/:matchId", updatePrediction);

module.exports = router;
