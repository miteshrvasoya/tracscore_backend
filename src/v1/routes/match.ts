import express from "express";
import {
  addTournamentMatchFixture,
  addTournamentMatchFixtureSchema, addBallByBallDataSchema, addBallByBallData,
  fetchMatchCommentary, fetchMatchDetailsSchema, fetchMatchHighlights, fetchMatchOvers, fetchMatchScorecard,
  listMatches,
  listMatchesValidation,
  liveMatchDetails,
  listLiveMatches
} from "../../controllers/match";

const router = express.Router();

router.post("/list", listMatchesValidation, listMatches);
router.post("/list/status", listLiveMatches);
router.post("/live", liveMatchDetails);
router.post("/commentary", fetchMatchDetailsSchema, fetchMatchCommentary);
router.post("/highlights", fetchMatchDetailsSchema, fetchMatchHighlights);
router.post("/overs", fetchMatchDetailsSchema, fetchMatchOvers);
router.post("/scorecard", fetchMatchDetailsSchema, fetchMatchScorecard);
router.post("/add", addTournamentMatchFixtureSchema, addTournamentMatchFixture);

router.post("/ball_by_ball/add", addBallByBallDataSchema, addBallByBallData);

module.exports = router;
