import express from "express";
import {
  addTournamentMatchFixture,
  addTournamentMatchFixtureSchema, addBallByBallDataSchema, addBallByBallData,
  fetchMatchCommentary, fetchMatchDetailsSchema, fetchMatchHighlights, fetchMatchOvers, fetchMatchScorecard,
  listMatches,
  listMatchesValidation,
  liveMatchDetails,
  listLiveMatches,
  fetchMatchById
} from "../../controllers/match";

const router = express.Router();

router.post("/list", listMatchesValidation, listMatches);
router.get("/list/status", listLiveMatches);
router.post("/live", liveMatchDetails);
router.post("/commentary", fetchMatchDetailsSchema, fetchMatchCommentary);
router.post("/highlights", fetchMatchDetailsSchema, fetchMatchHighlights);
router.post("/overs", fetchMatchDetailsSchema, fetchMatchOvers);
router.post("/scorecard", fetchMatchDetailsSchema, fetchMatchScorecard);
router.post("/add", addTournamentMatchFixtureSchema, addTournamentMatchFixture);

//Routes for the single match
router.get("/:matchId", fetchMatchById);
router.post("/:matchId/commentary", fetchMatchDetailsSchema, fetchMatchCommentary);
router.post("/:matchId/highlights", fetchMatchDetailsSchema, fetchMatchHighlights);
router.post("/:matchId/overs", fetchMatchDetailsSchema, fetchMatchOvers);
router.post("/:matchId/scorecard", fetchMatchDetailsSchema, fetchMatchScorecard);


router.post("/ball_by_ball/add", addBallByBallDataSchema, addBallByBallData);

module.exports = router;
