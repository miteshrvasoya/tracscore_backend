import express from "express";
import {login, loginSchema, signup, signupSchema} from "../../controllers/auth";

const router = express.Router();

router.post("/login", loginSchema, login);
router.post("/signup", signupSchema, signup);

module.exports = router;
