import express from "express";
import {addNewTeam, addNewTeamSchema} from "../../controllers/team";

const router = express.Router();

router.post("/add", addNewTeamSchema, addNewTeam);

module.exports = router;
