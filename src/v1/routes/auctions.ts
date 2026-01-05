import express from "express";
import {
  listAuctions,
  getAuctionById,
  createAuction,
  createAuctionSchema,
  startAuction,
  pauseAuction,
  resumeAuction,
  endAuction,
  updateAuction,
  deleteAuction
} from "../../controllers/auctions";
import {
  getAuctionPlayers,
  nominatePlayer,
  nominatePlayerSchema,
  markPlayerSold,
  markPlayerUnsold,
  placeBid,
  placeBidSchema,
  getLiveBids,
  getAuctionResults
} from "../../controllers/bidding";

const router = express.Router();

// Auction management
router.get("/", listAuctions);
router.get("/:auctionId", getAuctionById);
router.post("/", createAuctionSchema, createAuction);
router.put("/:auctionId", updateAuction);
router.delete("/:auctionId", deleteAuction);

// Auction control
router.post("/:auctionId/start", startAuction);
router.post("/:auctionId/pause", pauseAuction);
router.post("/:auctionId/resume", resumeAuction);
router.post("/:auctionId/end", endAuction);

// Player pool management
router.get("/:auctionId/players", getAuctionPlayers);
router.post("/:auctionId/nominate", nominatePlayerSchema, nominatePlayer);
router.post("/:auctionId/mark-sold", markPlayerSold);
router.post("/:auctionId/mark-unsold", markPlayerUnsold);

// Bidding
router.post("/:auctionId/bid", placeBidSchema, placeBid);
router.get("/:auctionId/bids/live", getLiveBids);

// Results
router.get("/:auctionId/results", getAuctionResults);

module.exports = router;
