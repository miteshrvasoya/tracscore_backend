import express from "express";
import {
  getDashboardStats,
  getRecentMatches,
  getRecentTournaments
} from "../../controllers/admin";

const router = express.Router();

router.get("/dashboard/stats", getDashboardStats);
router.get("/dashboard/recent-matches", getRecentMatches);
router.get("/dashboard/recent-tournaments", getRecentTournaments);

module.exports = router;
