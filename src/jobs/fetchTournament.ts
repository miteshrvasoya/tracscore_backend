import axios from "axios";
import {db} from "../models/db";
import { parse as dateParse, format as dateFormat } from 'date-fns';

const API_KEY = "e09b1921-5c1f-4d1b-bfdc-3958efae1e55";
const BASE_URL = "https://api.cricapi.com/v1";

async function fetchAndStoreSeries(organizationId: number) {
  console.log("📡 Fetching Series & Match Info from CricAPI...");
  try {
    const response = await axios.get(`${BASE_URL}/series?apikey=${API_KEY}&offset=0`);
    console.log("Response: ", response);
    if (response.data.status !== "success") {
      console.error("Failed to fetch series data.");
      return;
    }

    for (const series of response.data.data) {
      console.log("Series: ", series);
      const insertQuery = `
                INSERT INTO tournaments (title, start_date, end_date, total_teams, total_matches, organization_id)
                VALUES ($1, $2, $3, $4, $5, $6)
                RETURNING id;
            `;

      let dbobj = new db();
      let year: string = series.startDate.split("-")[0];
      let end_date:string = year + " " + series.endDate;
      const parsedDate = dateParse(end_date, 'yyyy MMM dd', new Date());
      const formattedDate = dateFormat(parsedDate, 'yyyy-MM-dd');

      const tournamentId = await dbobj.executeQuery(insertQuery, [
        series.name,
        series.startDate,
        formattedDate,
        series.squads,
        series.matches || 0,
        organizationId
      ]);
      console.log(`Inserted Series: ${series.name} with ID: ${tournamentId}`);

      await fetchAndStoreMatches(series.id, tournamentId);
    }
  } catch (error) {
    console.error("Error fetching series:", error);
  }
}

async function fetchAndStoreMatches(seriesId: string, tournamentId: number) {
  try {
    const response = await axios.get(`${BASE_URL}/series_info?apikey=${API_KEY}&id=${seriesId}`);
    if (response.data.status !== "success") {
      console.error("Failed to fetch matches for series:", seriesId);
      return;
    }

    for(const match of response.data.data.matchList) {
      await fetchAndStoreMatchInfo(match.id, tournamentId);
    }
  } catch (error: any) {
    console.error("Error fetching matches:", error.message);
  }
}

async function fetchAndStoreMatchInfo(matchId: string, tournamentId: number) {
  try {
    const response = await axios.get(`${BASE_URL}/match_info?apikey=${API_KEY}&id=${matchId}`);
    if (response.data.status !== "success") {
      console.error("Failed to fetch match info:", matchId);
      return;
    }

    let organizer_id: number = 1;
    const matchData = response.data.data;

    console.log("Match Data: ", matchData);

    let dbobj = new db();

    // Fetch or insert teams and get their IDs
    let teamIds: number[] = [];
    for (const teamName of matchData.teams) {
      const teamId = await getOrInsertTeam(teamName, dbobj);
      console.log("---- Team Id: ", teamId);
      teamIds.push(teamId);
    }

    let toss_winner_id: number | null = null;
    if(matchData.matchStarted) {
      // Fetch Toss Winner Team ID
      toss_winner_id = await getOrInsertTeam(matchData.tossWinner, dbobj);
      console.log("Toss Winner Team Id: ", toss_winner_id);
    }

    let match_winner_id: number | null = null;
    if(matchData.matchEnded) {
      // Fetch Match Winner Team ID
      match_winner_id = await getOrInsertTeam(matchData.matchWinner, dbobj);
      console.log("Match Winner Team Id: ", match_winner_id);
    }

    // Insert match into database
    const insertMatchQuery = `
      INSERT INTO matches (organizer_id, tournament_id, external_match_id, match_date, venue, format, status, toss_winner_team_id, match_winner_team_id, team_ids)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id;
    `;

    const matchInsertResult = await dbobj.executeQuery(insertMatchQuery, [
      organizer_id,
      tournamentId,
      matchData.id,
      matchData.date,
      matchData.venue,
      matchData.matchType,
      matchData.status,
      toss_winner_id,
      match_winner_id,
      JSON.stringify(teamIds),
    ]);

    console.log("matchInsertResult : ", matchInsertResult);

    const dbMatchId = matchInsertResult;
    console.log(`Inserted Match: ${matchData.name} with ID: ${dbMatchId}`);

    // Store match scores
    await fetchAndStoreMatchScores(matchData, dbMatchId, dbobj);
  } catch (error) {
    console.error("Error fetching match info:", error);
  }
}

async function fetchAndStoreMatchScores(matchData: any, dbMatchId: number, dbobj: any) {
  console.log("fetchAndStoreMatchScores", matchData);
  try {
    if (!matchData.score) return;

    for (const score of matchData.score) {
      let teamName = score.inning.split(" Inning")[0];
      const teamId = await getOrInsertTeam(teamName, dbobj);

      // Insert match score
      const insertScoreQuery = `
        INSERT INTO match_scores (match_id, team_id, inning_no, runs, wickets, overs)
        VALUES ($1, $2, $3, $4, $5, $6);
      `;

      let scoreResult = await dbobj.executeQuery(insertScoreQuery, [
        dbMatchId,
        teamId,
        score.inning.includes("1") ? 1 : 2,
        score.r,
        score.w,
        score.o
      ]);

      console.log("scoreResult: ", scoreResult);

      console.log(`Inserted Score for ${teamName} (${score.inning}): ${score.r} runs`);
    }
  } catch (error) {
    console.error("Error fetching match scores:", error);
  }
}

/**
 * Fetch team ID if exists, otherwise insert and return new ID
 */
async function getOrInsertTeam(teamName: string, dbobj: any): Promise<number> {
  const findTeamQuery = `SELECT id FROM teams WHERE full_name = $1 AND organization_id = 1 LIMIT 1;`;
  const teamResult = await dbobj.executeQuery(findTeamQuery, [teamName]);

  console.log("Team Result:", teamResult);

  if (teamResult.length > 0 && teamResult[0].id) {
    return teamResult[0].id; // Return existing team_id
  } else {
    const insertTeamQuery = `INSERT INTO teams (short_name, full_name, organization_id) VALUES ($1, $2, 1) RETURNING id;`;
    const insertResult = await dbobj.executeQuery(insertTeamQuery, [teamName, teamName]);

    console.log("Inserted Team:", insertResult);
    return insertResult; // Return new team_id
  }
}

fetchAndStoreSeries(1);

