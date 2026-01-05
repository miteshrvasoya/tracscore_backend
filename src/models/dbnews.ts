import {db} from "./db";
import {responseWithData, returnWithDataDefault} from "../utils/custom_types";

export class dbNews extends db {
  constructor() {
    super();
    this.table = "news";
  }

  // Get all news with pagination and filters
  async selectAllNews(filters: any = {}) {
    let whereConditions: string[] = [];
    
    if (filters.category) {
      whereConditions.push(`category = '${filters.category}'`);
    }
    if (filters.status) {
      whereConditions.push(`status = '${filters.status}'`);
    }

    this.where = whereConditions.length > 0 ? whereConditions.join(' AND ') : '';
    this.orderBy = "created_at DESC";
    
    if (filters.limit) {
      this.rpp = Number(filters.limit);
    }

    return this.select(`
      id,
      title,
      excerpt,
      content,
      author,
      category,
      image_url,
      status,
      published_date,
      created_at,
      updated_at
    `);
  }

  // Get news by ID
  async selectNewsById(newsId: number) {
    this.where = `id = ${newsId}`;
    const result = await this.select(`
      id,
      title,
      excerpt,
      content,
      author,
      category,
      image_url,
      status,
      published_date,
      created_at,
      updated_at
    `);
    return result && result[0] ? result[0] : null;
  }

  // Create news
  async createNews(newsData: any) {
    const data = {
      title: newsData.title,
      excerpt: newsData.excerpt || '',
      content: newsData.content,
      author: newsData.author || 'Admin',
      category: newsData.category || 'General',
      image_url: newsData.image_url || null,
      status: newsData.status || 'draft',
      published_date: newsData.published_date || new Date().toISOString()
    };

    return await this.insert([data]);
  }

  // Update news
  async updateNews(newsId: number, updateData: any) {
    this.where = `WHERE id = ${newsId}`;
    
    const allowedFields = [
      'title', 'excerpt', 'content', 'author', 'category',
      'image_url', 'status', 'published_date'
    ];

    const data: any = {};
    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        data[field] = updateData[field];
      }
    });

    data.updated_at = new Date().toISOString();

    return await this.update(data);
  }

  // Delete news
  async deleteNews(newsId: number) {
    this.where = `id = ${newsId}`;
    return await this.delete();
  }
}
