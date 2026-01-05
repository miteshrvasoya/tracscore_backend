import {db} from "./db";

export class dbPredictions extends db {
  constructor() {
    super();
    this.table = "predictions";
  }

  // Get all predictions
  async selectAllPredictions() {
    this.orderBy = "created_at DESC";
    return this.select(`
      id,
      match_id,
      team1_win_probability,
      team2_win_probability,
      predicted_winner_team_id,
      prediction_factors,
      created_at,
      updated_at
    `);
  }

  // Get prediction by match ID
  async selectPredictionByMatchId(matchId: number) {
    this.where = `match_id = ${matchId}`;
    const result = await this.select(`
      id,
      match_id,
      team1_win_probability,
      team2_win_probability,
      predicted_winner_team_id,
      prediction_factors,
      created_at,
      updated_at
    `);
    return result && result[0] ? result[0] : null;
  }

  // Create prediction
  async createPrediction(predictionData: any) {
    const data = {
      match_id: predictionData.match_id,
      team1_win_probability: predictionData.team1_win_probability || 50,
      team2_win_probability: predictionData.team2_win_probability || 50,
      predicted_winner_team_id: predictionData.predicted_winner_team_id || null,
      prediction_factors: JSON.stringify(predictionData.prediction_factors || {})
    };

    return await this.insert([data]);
  }

  // Update prediction
  async updatePrediction(matchId: number, updateData: any) {
    this.where = `WHERE match_id = ${matchId}`;
    
    const data: any = {};
    if (updateData.team1_win_probability !== undefined) {
      data.team1_win_probability = updateData.team1_win_probability;
    }
    if (updateData.team2_win_probability !== undefined) {
      data.team2_win_probability = updateData.team2_win_probability;
    }
    if (updateData.predicted_winner_team_id !== undefined) {
      data.predicted_winner_team_id = updateData.predicted_winner_team_id;
    }
    if (updateData.prediction_factors !== undefined) {
      data.prediction_factors = JSON.stringify(updateData.prediction_factors);
    }

    data.updated_at = new Date().toISOString();

    return await this.update(data);
  }
}
