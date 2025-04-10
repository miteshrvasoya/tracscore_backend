import { db } from "./db";

export class dbMatchScores extends db {
  constructor() {
    super();
    this.table = "match_scores";
  }

  async fetchMatchScores(match_ids: number[]) {
    if (!match_ids.length) return [];

    this.where = `match_id IN (${match_ids.join(", ")})`;
    this.orderBy = "inning_no ASC, updated_at DESC"; // Get latest score updates per inning

    let result: any = await this.select(`
        match_id, team_id, inning_no, runs, wickets, overs, updated_at
    `);

    return result;
  }
}

