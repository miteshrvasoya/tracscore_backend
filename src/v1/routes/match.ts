import express from "express";
import {
  addTournamentMatchFixture,
  addTournamentMatchFixtureSchema, addBallByBallDataSchema, addBallByBallData,
  fetchMatchCommentary, fetchMatchDetailsSchema, fetchMatchHighlights, fetchMatchOvers, fetchMatchScorecard,
  listMatches,
  listMatchesValidation,
  liveMatchDetails,
  listLiveMatches,
  fetchMatchById,
  fetchScorecard,
  fetchPartnerships
} from "../../controllers/match";

const router = express.Router();

router.post("/list", listMatchesValidation, listMatches);
router.get("/list/status", listLiveMatches);
router.post("/live", liveMatchDetails);
// router.post("/commentary", fetchMatchDetailsSchema, fetchMatchCommentary);
router.post("/highlights", fetchMatchDetailsSchema, fetchMatchHighlights);
router.post("/overs", fetchMatchDetailsSchema, fetchMatchOvers);
router.post("/scorecard", fetchMatchDetailsSchema, fetchMatchScorecard);
router.post("/add", addTournamentMatchFixtureSchema, addTournamentMatchFixture);

//Routes for the single match
router.get("/:matchId", fetchMatchById);
router.get("/:matchId/scorecard", fetchScorecard);
router.get("/:matchId/commentary", fetchMatchCommentary);
router.get("/:matchId/partnerships", fetchPartnerships);
router.get("/:matchId/highlights", fetchMatchHighlights);
router.get("/:matchId/overs", fetchMatchOvers);


router.post("/ball_by_ball/add", addBallByBallDataSchema, addBallByBallData);

module.exports = router;
