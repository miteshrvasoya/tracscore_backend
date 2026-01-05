import express from "express";
import {
  listNews,
  getNewsById,
  createNews,
  createNewsSchema,
  updateNews,
  updateNewsSchema,
  deleteNews
} from "../../controllers/news";

const router = express.Router();

router.get("/", listNews);
router.get("/:newsId", getNewsById);
router.post("/", createNewsSchema, createNews);
router.put("/:newsId", updateNewsSchema, updateNews);
router.delete("/:newsId", deleteNews);

module.exports = router;
