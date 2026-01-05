import {NextFunction, Request, Response} from "express";
import Joi from "joi";
import {schemaValidation} from "../utils/validation";
import {responseWithData, returnWithDataDefault} from "../utils/custom_types";
import {sendResponse} from "../utils/functions";
import {dbNews} from "../models/dbnews";

// List all news
export const listNews = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const filters = req.query;
    let newsObj = new dbNews();
    const news = await newsObj.selectAllNews(filters);

    return_data.error = false;
    return_data.data = news;
    return_data.message = "News fetched successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching news";
  }

  sendResponse(res, return_data);
}

// Get news by ID
export const getNewsById = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { newsId } = req.params;
    let newsObj = new dbNews();
    const news = await newsObj.selectNewsById(Number(newsId));

    if (!news) {
      return_data.error = true;
      return_data.message = "News not found";
    } else {
      return_data.error = false;
      return_data.data = news;
      return_data.message = "News fetched successfully";
    }
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error fetching news";
  }

  sendResponse(res, return_data);
}

// Create news schema
export const createNewsSchema = async (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    title: Joi.string().required(),
    excerpt: Joi.string().optional(),
    content: Joi.string().required(),
    author: Joi.string().optional(),
    category: Joi.string().optional(),
    image_url: Joi.string().optional(),
    status: Joi.string().valid('draft', 'published').optional(),
    published_date: Joi.string().optional(),
  }).unknown(true);

  const {error} = schemaValidation(schema, req.body);

  if (error) {
    let result : responseWithData = {
      error : true,
      message : error.message,
      data : []
    }
    sendResponse(res, result);
    return;
  }

  next();
}

// Create news
export const createNews = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    let newsObj = new dbNews();
    const newsId = await newsObj.createNews(req.body);

    return_data.error = false;
    return_data.data = { id: newsId };
    return_data.message = "News created successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error creating news";
  }

  sendResponse(res, return_data);
}

// Update news schema
export const updateNewsSchema = async (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    title: Joi.string().optional(),
    excerpt: Joi.string().optional(),
    content: Joi.string().optional(),
    author: Joi.string().optional(),
    category: Joi.string().optional(),
    image_url: Joi.string().optional(),
    status: Joi.string().valid('draft', 'published').optional(),
    published_date: Joi.string().optional(),
  }).unknown(true);

  const {error} = schemaValidation(schema, req.body);

  if (error) {
    let result : responseWithData = {
      error : true,
      message : error.message,
      data : []
    }
    sendResponse(res, result);
    return;
  }

  next();
}

// Update news
export const updateNews = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { newsId } = req.params;
    let newsObj = new dbNews();
    await newsObj.updateNews(Number(newsId), req.body);

    return_data.error = false;
    return_data.message = "News updated successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error updating news";
  }

  sendResponse(res, return_data);
}

// Delete news
export const deleteNews = async (req: Request, res: Response) => {
  let return_data: responseWithData = {...returnWithDataDefault};

  try {
    const { newsId } = req.params;
    let newsObj = new dbNews();
    await newsObj.deleteNews(Number(newsId));

    return_data.error = false;
    return_data.message = "News deleted successfully";
  } catch (error: any) {
    return_data.error = true;
    return_data.message = error.message || "Error deleting news";
  }

  sendResponse(res, return_data);
}
