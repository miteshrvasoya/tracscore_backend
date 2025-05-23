import { db } from "./db";
import { returnWithData, returnWithDataDefault } from "../utils/custom_types";
import { findIndex as lodash_findIndex, map as lodash_map, groupBy as lodash_groupBy } from "lodash";
import { dbTeams } from "./dbteams";
import { dbTournaments } from "./dbtournaments";
import moment from "moment/moment";
import { dbMatchScores } from "./dbmatchscores";
import { dbBallByBallData } from "./dbBallByBallData";

export class dbMatches extends db {
  constructor() {
    super();
    this.table = "matches";
  }

  async listMatches(series_id: number = 0, organizer_id: number = 0) {
    let return_data: returnWithData = { ...returnWithDataDefault };

    if (series_id > 0) this.where += " AND tournament_id = " + series_id;
    if (organizer_id > 0) this.where += " AND organizer_id = " + organizer_id;

    this.orderBy = " matches.id ASC";

    let match_details: any[] = await this.select(`
        matches.id AS match_id, matches.format, matches.organizer_id, matches.tournament_id, 
        matches.team_ids, matches.toss_winner_team_id, matches.match_winner_team_id, 
        matches.total_overs, matches.start_time, matches.end_time, matches.status, 
        matches.notes_1, matches.toss_decision
    `);

    if (!match_details || match_details.length <= 0) {
      return_data.data = [];
      return_data.error = false;
      return_data.message = "No Matches Found";
      return return_data;
    }

    let team_ids: number[] = [
      ...new Set(match_details.flatMap((match) => match.team_ids.split(",").map(Number)))
    ];

    let teamsObj = new dbTeams();
    let teams_data: any[] = await teamsObj.fetchTeamsList(team_ids);

    let match_ids: number[] = [...new Set(match_details.map((match) => match.match_id))];
    //console.log('match_ids: ', match_ids);

    let match_scoresObj = new dbMatchScores();
    let match_scores_details = await match_scoresObj.fetchMatchScores(match_ids);
    //console.log('match_scores_details: ', match_scores_details);
    let group_by_match_score_details = lodash_groupBy(match_scores_details, "match_id");

    let series_ids: number[] = [...new Set(match_details.map(match => match.tournament_id))];

    let seriesObj = new dbTournaments();
    let series_data: any[] = await seriesObj.fetchSeriesList(series_ids);

    let match_data: any[] = [];

    for (let match of match_details) {
      let match_id = match.match_id;
      let [team1_id, team2_id] = match.team_ids.split(",").map(Number);

      let team1_index = lodash_findIndex(teams_data, { team_id: team1_id });
      let team2_index = lodash_findIndex(teams_data, { team_id: team2_id });

      let team1_data = teams_data[team1_index] || {};
      let team2_data = teams_data[team2_index] || {};

      let match_score_details = group_by_match_score_details[match_id] || [];

      let team1_score = match_score_details.find(score => score.team_id === team1_id) || { runs: 0, wickets: 0, overs: 0 };
      let team2_score = match_score_details.find(score => score.team_id === team2_id) || { runs: 0, wickets: 0, overs: 0 };

      let required_runs = null;
      let remaining_balls = null;

      if (match.status === "live") {
        let max_balls = match.total_overs * 6;
        let balls_bowled = Math.floor(team2_score.overs) * 6 + (team2_score.overs % 1) * 10;
        remaining_balls = max_balls - balls_bowled;
        required_runs = team1_score.runs - team2_score.runs + 1;
      }

      let data = {
        match_id: match.match_id,
        match_format: match.format,
        organizer_id: match.organizer_id,
        toss_winner_team_id: match.toss_winner_team_id,
        match_winner_team_id: match.match_winner_team_id,
        total_overs: match.total_overs,
        start_time: match.start_time,
        end_time: match.end_time,
        status: match.status,
        notes_1: match.notes_1,
        teams_details: {
          team1: { ...team1_data },
          team2: { ...team2_data }
        },
        score_details: [
          { team_id: team1_id, runs: team1_score.runs, wickets: team1_score.wickets, overs: team1_score.overs },
          { team_id: team2_id, runs: team2_score.runs, wickets: team2_score.wickets, overs: team2_score.overs }
        ],
        required_runs,
        remaining_balls,
        series_details: series_data.find(series => series.series_id === match.tournament_id) || {},
        toss_decision: match.toss_decision
      };

      match_data.push(data);
    }

    return_data.error = false;
    return_data.data = match_data;
    return_data.message = "Matches List Fetched";
    return return_data;
  }

  async listMatchesByStatus(status: string) {
    let return_data: returnWithData = { ...returnWithDataDefault };

    const status_lower = status.toLowerCase();
    const valid_statuses = ["live", "upcoming", "completed"];
    if (!valid_statuses.includes(status_lower)) {
      return_data.error = true;
      return_data.message = "Invalid status type";
      return return_data;
    }

    //console.log(`Fetching ${status} matches`);

    this.where += ` status = '${status_lower}'`;
    this.orderBy = " matches.start_time ASC";

    let match_details: any[] = await this.select(`
    matches.id AS match_id, matches.format, matches.organizer_id, matches.tournament_id, 
    matches.team_ids, matches.toss_winner_team_id, matches.match_winner_team_id, 
    matches.total_overs, matches.start_time, matches.status, matches.venue,
    matches.notes_1, matches.toss_decision
  `);

    if (!match_details || match_details.length <= 0) {
      return_data.data = [];
      return_data.error = false;
      return_data.message = `No ${status} Matches Found`;
      return return_data;
    }

    let team_ids: number[] = [
      ...new Set(match_details.flatMap((match) => match.team_ids.split(",").map(Number)))
    ];

    let teamsObj = new dbTeams();
    let teams_data: any[] = await teamsObj.fetchTeamsList(team_ids);

    let match_ids: number[] = match_details.map(m => m.match_id);
    let match_scoresObj = new dbMatchScores();
    let match_scores = await match_scoresObj.fetchMatchScores(match_ids);
    let grouped_scores = lodash_groupBy(match_scores, "match_id");

    let tournament_ids: number[] = [...new Set(match_details.map(match => match.tournament_id))];
    let seriesObj = new dbTournaments();
    let series_data = await seriesObj.fetchSeriesList(tournament_ids);

    const getRelativeDate = (matchTime: string) => {
      const matchDate = new Date(matchTime);
      const today = new Date();
      const diffInDays = Math.floor((matchDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

      if (diffInDays === 0) return "Today";
      if (diffInDays === 1) return "Tomorrow";
      if (diffInDays === -1) return "Yesterday";

      return matchDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    };

    let match_data = await Promise.all(match_details.map(async (match) => {
      let [team1_id, team2_id] = match.team_ids.split(",").map(Number);
      let team1 = teams_data.find(t => t.team_id === team1_id) || {};
      let team2 = teams_data.find(t => t.team_id === team2_id) || {};
      let scoreDetails = grouped_scores[match.match_id] || [];

      let team1_score = scoreDetails.find((s: any) => s.team_id === team1_id) || {};
      let team2_score = scoreDetails.find((s: any) => s.team_id === team2_id) || {};

      const formatScore = (score: any) => {
        if (score.runs != null && score.wickets != null) {
          return `${score.runs}/${score.wickets}`;
        }
        return status_lower === "upcoming" ? null : "Yet to bat";
      };

      const formatOvers = (score: any) => {
        return score.overs != null ? `${score.overs}` : null;
      };

      let formattedDate = getRelativeDate(match.start_time);
      let formattedTime = new Date(match.start_time).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }) + " IST";

      // 🔽 ADDITION: Fetch live batter and bowler summaries
      let battingSummary = null;
      let bowlingSummary = null;

      if (status_lower === "live") {
        // current not out batters
        const batters = await this.executeQuery(`
        SELECT CONCAT(p.first_name, ' ', p.last_name) as full_name, ps.runs_scored, ps.balls_faced
        FROM player_scorecards ps
        JOIN players p ON p.id = ps.player_id
        WHERE ps.match_id = $1 AND ps.is_out = false
        ORDER BY ps.batting_position ASC
        LIMIT 2
      `, [match.match_id]);

        battingSummary = batters.map((b: any) => `${b.full_name} ${b.runs_scored}(${b.balls_faced})`).join(", ");

        // top 2 bowlers
        const bowlers = await this.executeQuery(`
        SELECT CONCAT(p.first_name, ' ', p.last_name) as full_name, ps.wickets_taken, ps.runs_conceded
        FROM player_scorecards ps
        JOIN players p ON p.id = ps.player_id
        WHERE ps.match_id = $1 AND ps.wickets_taken > 0
        ORDER BY ps.wickets_taken DESC, ps.runs_conceded ASC
        LIMIT 2
      `, [match.match_id]);

        bowlingSummary = bowlers.map((b: any) => `${b.full_name} ${b.wickets_taken}/${b.runs_conceded}`).join(", ");
      }

      return {
        id: match.match_id,
        team1: {
          name: team1.full_name || "Team A",
          code: team1.short_name || "A",
          score: formatScore(team1_score),
          overs: formatOvers(team1_score),
        },
        team2: {
          name: team2.full_name || "Team B",
          code: team2.short_name || "B",
          score: formatScore(team2_score),
          overs: formatOvers(team2_score),
        },
        date: formattedDate,
        time: formattedTime,
        venue: match.venue || "Unknown Venue",
        tournament: (series_data.find((s: any) => s.series_id === match.tournament_id) || {}).series_name || "Tournament",
        status: status,
        ...(status_lower === "completed" ? { result: match.notes_1 || "" } : {}),
        ...(status_lower === "live" ? { battingSummary, bowlingSummary } : {})
      };
    }));

    //console.log(`${status} Match Data in Final Format:`, match_data);

    return_data.error = false;
    return_data.data = match_data;
    return_data.message = `${status} Matches Fetched`;
    return return_data;
  }

  async fetchMatch(match_id: number) {
    let return_data: returnWithData = { ...returnWithDataDefault };


    return_data.error = false;
    return_data.message = "Match Details fetched";
    return return_data;
  }

  // Function to fetch current match Info like which team is batting and which team is bowling
  async matchCurrentInfo(match_id: number) {
    this.where = " match_id = " + match_id;
    return await this.select();
  }

  //Add Match
  async addMatch(match_data: any) {
    console.log('match_data: ', match_data);
    // Prepare the insert object based on the matches table DDL
    const insertData: any = {
      tournament_id: match_data.tournament_id,
      match_date: match_data.match_date,
      venue: match_data.venue || null,
      format: match_data.format,
      toss_winner_team_id: match_data.toss_winner_team_id || null,
      match_winner_team_id: match_data.match_winner_team_id || null,
      longitude: match_data.longitude || null,
      latitude: match_data.latitude || null,
      start_time: match_data.start_time || null,
      end_time: match_data.end_time || null,
      status: match_data.status || null,
      notes_1: match_data.notes_1 || null,
      total_overs: match_data.total_overs || 0,
      organizer_id: match_data.organizer_id,
      current_batting_team: match_data.current_batting_team || null,
      current_bowling_team: match_data.current_bowling_team || null,
      team_ids: match_data.team_ids || null,
      toss_decision: match_data.toss_decision || null,
      external_match_id: match_data.external_match_id || null
    };

    // Insert into the matches table
    const result = await this.insert([insertData]);
    return result;
  }

  //Add Tournament Match Fixture
  async saveTournamentMatchesFixture(tournament_id: number, organizer_id: number, fixture_data: any[]) {
    let return_data: returnWithData = { ...returnWithDataDefault };

    let matches_data = lodash_map(fixture_data, (data) => {
      return {
        tournament_id: tournament_id,
        organizer_id: organizer_id,
        total_overs: data.total_overs,
        team_ids: data.selected_teams.join(","),
        format: data.match_format,
        venue: "",
        status: "upcoming",
        start_time: moment(data.match_datetime).format("DD-MM-YYYY hh:mm:ss"),
        match_date: moment(data.match_datetime).format("DD-MM-YYYY"),
      }
    });

    let insert_data: any = await this.insertBulk(matches_data);

    if (!insert_data || insert_data == 0) {
      return_data.message = "Something went Wrong. Please Try Again.";
      return return_data;
    }

    return_data.error = true;
    return_data.message = "Match Fixture Added Successfully";
    return return_data;
  }

  //Add Ball By Ball
  async addBallByBallDataRedis(organizer_id: number, tournament_id: number, match_id: number, ball_data: any) {
    //console.log("ball_data : ", ball_data);
    //console.log("Organizer ID:", organizer_id);
    //console.log("tournament_id:", tournament_id);
    //console.log("match_id:", match_id);

    const ballByBallDataObj: any = new dbBallByBallData();
    let addData: any = await ballByBallDataObj.addBallByBallData(match_id, organizer_id, tournament_id, ball_data);

    let return_data: returnWithData = { ...returnWithDataDefault };
    return return_data;
  }

  async liveMatchDetails(match_id: number) {
    //console.log('match_id: ', match_id);
    let return_data: returnWithData = { ...returnWithDataDefault };

    // Fetch match details
    const matchDetailsQuery = `
        SELECT venue, toss_winner_team_id, toss_decision, status as match_status
        FROM matches 
        WHERE id = ${match_id};
    `;
    //console.log("Match Details Query:", matchDetailsQuery);
    const matchDetails = await this.executeQuery(matchDetailsQuery);

    // Fetch match scores
    const matchScoresQuery = `
        SELECT team_id, runs, wickets, overs, inning_no
        FROM match_scores 
        WHERE match_id = ${match_id} 
        ORDER BY inning_no DESC 
        LIMIT 2;
    `;
    //console.log("Match Scores Query:", matchScoresQuery);
    const matchScores = await this.executeQuery(matchScoresQuery);

    // Identify batting and bowling teams
    let battingTeam = null;
    let bowlingTeam = null;
    let currentInning = null;
    let targetRuns = 0;

    if (matchScores.length > 0) {
      battingTeam = matchScores[0].team_id;
      currentInning = matchScores[0].inning_no;
      if (matchScores.length > 1) {
        bowlingTeam = matchScores[1].team_id;
        targetRuns = matchScores[1].runs + 1; // Target is 1 more than previous inning's score
      }
    }

    // Fetch team names
    const teamsQuery = `
        SELECT id, full_name FROM teams 
        WHERE id IN (${battingTeam || -1}, ${bowlingTeam || -1}, ${matchDetails[0]?.toss_winner_team_id || -1});
    `;
    //console.log("Teams Query:", teamsQuery);
    const teams = await this.executeQuery(teamsQuery);

    // Create a mapping of team_id to team_name
    const teamMap: { [key: number]: string } = {};
    teams.forEach((team: any) => {
      teamMap[team.id] = team.full_name;
    });

    // Calculate match stats (CRR, RRR, etc.)
    let current_run_rate = 0, required_run_rate = 0, required_runs = 0, remaining_balls = 0, projected_score = 0;
    if (matchScores.length > 0) {
      const { runs, overs } = matchScores[0];
      current_run_rate = overs > 0 ? (runs / overs) : 0;

      if (targetRuns > 0) {
        required_runs = targetRuns - runs;
        remaining_balls = 120 - (overs * 6); // Assuming a 20-over match (120 balls total)
        required_run_rate = remaining_balls > 0 ? (required_runs / (remaining_balls / 6)) : 0;
      }

      projected_score = Math.round(current_run_rate * 20);
    }

    // Fetch top batsman
    const topBatsmanQuery = `
        SELECT p.first_name || ' ' || p.last_name AS name, SUM(ms.runs_scored) AS runs,  SUM(ms.balls_faced) AS balls
        FROM match_scorecards ms
        JOIN players p ON ms.player_id = p.id
        WHERE ms.match_id = ${match_id}
        GROUP BY p.id
        ORDER BY runs DESC 
        LIMIT 1;
    `;
    //console.log("Top Batsman Query:", topBatsmanQuery);
    const topBatsman = await this.executeQuery(topBatsmanQuery);

    // Fetch top bowler
    const topBowlerQuery = `
        SELECT p.first_name || ' ' || p.last_name AS name, SUM(ms.wickets_taken) AS wickets 
        FROM match_scorecards ms
        JOIN players p ON ms.player_id = p.id
        WHERE ms.match_id = ${match_id}
        GROUP BY p.id
        ORDER BY wickets DESC 
        LIMIT 1;
    `;
    //console.log("Top Bowler Query:", topBowlerQuery);
    const topBowler = await this.executeQuery(topBowlerQuery);

    // Fetch striker and non-striker
    const battersQuery = `
        SELECT p.id, p.first_name || ' ' || p.last_name AS name, ms.runs_scored, ms.balls_faced, ms.fours, ms.sixes, ms.strike_rate
        FROM match_scorecards ms
        JOIN players p ON ms.player_id = p.id
        WHERE ms.match_id = ${match_id} AND ms.team_id = ${battingTeam} AND ms.is_out = false
        ORDER BY ms.batting_position ASC
        LIMIT 2;
    `;
    //console.log("Batters Query:", battersQuery);
    const batters = await this.executeQuery(battersQuery);
    const striker = batters.length > 0 ? batters[0] : {};
    const nonStriker = batters.length > 1 ? batters[1] : {};

    // Fetch current bowler
    const bowlerQuery = `
        SELECT p.id, p.first_name || ' ' || p.last_name AS name, ms.overs_bowled, ms.wickets_taken, ms.runs_conceded, ms.bowling_economy
        FROM match_scorecards ms
        JOIN players p ON ms.player_id = p.id
        WHERE ms.match_id = ${match_id} AND ms.team_id = ${bowlingTeam} AND ms.overs_bowled > 0
        ORDER BY ms.overs_bowled DESC 
        LIMIT 1;
    `;
    //console.log("Current Bowler Query:", bowlerQuery);
    const currentBowler = await this.executeQuery(bowlerQuery);

    // Fetch previous bowler
    const prevBowlerQuery = `
        SELECT p.id, p.first_name || ' ' || p.last_name AS name, ms.overs_bowled, ms.wickets_taken, ms.runs_conceded, ms.bowling_economy
        FROM match_scorecards ms
        JOIN players p ON ms.player_id = p.id
        WHERE ms.match_id = ${match_id} AND ms.team_id = ${bowlingTeam} AND ms.overs_bowled > 0
        ORDER BY ms.overs_bowled DESC 
        OFFSET 1 LIMIT 1;
    `;
    //console.log("Previous Bowler Query:", prevBowlerQuery);
    const prevBowler = await this.executeQuery(prevBowlerQuery);

    return_data.error = false;
    return_data.message = "Match Details fetched";
    return_data.data.match_details = {
      ...matchDetails[0],
      toss_winner_team_name: teamMap[matchDetails[0]?.toss_winner_team_id] || "Unknown"
    };
    return_data.data.match_stats = {
      battingTeam: {
        id: battingTeam,
        name: teamMap[battingTeam] || "Unknown"
      },
      bowlingTeam: {
        id: bowlingTeam,
        name: teamMap[bowlingTeam] || "Unknown"
      },
      currentInning,
      targetRuns,
      current_run_rate,
      required_run_rate,
      required_runs,
      remaining_balls,
      projected_score,
      topBatsman: topBatsman.length > 0 ? topBatsman[0] : {},
      topBowler: topBowler.length > 0 ? topBowler[0] : {},
      striker,
      nonStriker,
      currentBowler: currentBowler.length > 0 ? currentBowler[0] : {},
      previousBowler: prevBowler.length > 0 ? prevBowler[0] : {}
    };

    return return_data;
  }

  async fetchMatchById(match_id: number) {
    try {
      // Step 1: Fetch base match + team + tournament details
      const matchQuery = `
      SELECT 
        m.id as match_id,
        m.status,
        m.start_time as date,
        m.venue,
        t.title as tournament_name,
        t1.id as team1_id, t1.short_name as team1_name, t1.logo_url as team1_logo,
        t2.id as team2_id, t2.short_name as team2_name, t2.logo_url as team2_logo
      FROM matches m
      JOIN tournaments t ON m.tournament_id = t.id
      JOIN teams t1 ON t1.id = (string_to_array(m.team_ids, ','))[1]::INTEGER
      JOIN teams t2 ON t2.id = (string_to_array(m.team_ids, ','))[2]::INTEGER
      WHERE m.id = $1;
      `;
      const matchResult = await this.executeQuery(matchQuery, [match_id])
      if (!matchResult || matchResult.length === 0) return null

      const match = matchResult[0]

      // Step 2: Fetch score info for both teams
      const scoreQuery = `
      SELECT team_id, CONCAT(runs, '/', wickets) AS score, overs 
      FROM match_scores 
      WHERE match_id = $1
    `
      const scores = await this.executeQuery(scoreQuery, [match_id])
      const scoreMap: Record<string, { score: string, overs: string }> = {}
      scores.forEach((row: any) => {
        scoreMap[row.team_id] = {
          score: row.score,
          overs: row.overs
        }
      })

      // Step 3: Build final object
      return {
        id: match.match_id,
        status: match.status,
        result: match.result,
        date: match.date.toISOString().split("T")[0],
        time: match.date.toISOString().split("T")[1].slice(0, 5),
        venue: match.venue,
        tournament: match.tournament_name,
        team1: {
          id: match.team1_id,
          name: match.team1_name,
          code: match.team1_code,
          logo: match.team1_logo,
          score: scoreMap[match.team1_id]?.score || null,
          overs: scoreMap[match.team1_id]?.overs || null
        },
        team2: {
          id: match.team2_id,
          name: match.team2_name,
          code: match.team2_code,
          logo: match.team2_logo,
          score: scoreMap[match.team2_id]?.score || null,
          overs: scoreMap[match.team2_id]?.overs || null
        }
      }
    } catch (error) {
      //console.error("Error fetching match header data:", error)
      return null
    }
  }

  /**
   * Fetches detailed scorecard data for a match, including both teams' batting innings.
   * Returns batter-wise stats for each team, total runs, balls, 4s, 6s, strike rate, etc.
   */
  async fetchScorecard(match_id: number) {
    const return_data: returnWithData = { ...returnWithDataDefault };

    //console.log("Fetching scorecard for match ID:", match_id);

    try {
      // 1. Fetch match, teams, and status
      const matchQuery = `
        SELECT 
          m.id as match_id,
          m.status,
          m.start_time,
          t1.id as team1_id, t1.full_name as team1_name, t1.short_name as team1_code,
          t2.id as team2_id, t2.full_name as team2_name, t2.short_name as team2_code
        FROM matches m
        JOIN teams t1 ON t1.id = (string_to_array(m.team_ids, ','))[1]::INTEGER
        JOIN teams t2 ON t2.id = (string_to_array(m.team_ids, ','))[2]::INTEGER
        WHERE m.id = $1
      `;
      //console.log("Match Query:", matchQuery);
      const matchRes = await this.executeQuery(matchQuery, [match_id]);
      //console.log("Match Result:", matchRes);

      if (!matchRes || matchRes.length === 0) {
        return_data.error = true;
        return_data.message = "Match not found";
        return return_data;
      }
      const match = matchRes[0];

      // 2. Fetch match_scores for both teams
      const scoreQuery = `
        SELECT team_id, CONCAT(runs, '/', wickets) AS score, overs 
        FROM match_scores 
        WHERE match_id = $1
      `;
      const scores = await this.executeQuery(scoreQuery, [match_id]);

      //console.log("Scores Query:", scoreQuery, "Result:", scores);

      const scoreMap: Record<string, { score: string, overs: string }> = {};
      scores.forEach((row: any) => {
        scoreMap[row.team_id] = {
          score: row.score,
          overs: row.overs
        };
      });

      // 3. Fetch batter-wise stats for both teams
      const battersQuery = `
        SELECT 
          ps.team_id,
          ps.player_id,
          p.first_name || ' ' || p.last_name AS player_name,
          ps.runs_scored AS runs,
          ps.balls_faced AS balls,
          ps.fours,
          ps.sixes,
          ps.strike_rate,
          ps.dismissal_type AS dismissal
        FROM player_scorecards ps
        JOIN players p ON ps.player_id = p.id
        WHERE ps.match_id = $1
        ORDER BY ps.team_id, ps.batting_position ASC
      `;
      const batters = await this.executeQuery(battersQuery, [match_id]);
      //console.log("Batters Query:", battersQuery, "Result:", batters);
      // Group by team
      const team1Innings = batters.filter((b: any) => b.team_id === match.team1_id).map((b: any) => ({
        playerId: b.player_id,
        playerName: b.player_name,
        runs: b.runs,
        balls: b.balls,
        fours: b.fours,
        sixes: b.sixes,
        strikeRate: b.strike_rate,
        dismissal: b.dismissal || "not out"
      }));
      const team2Innings = batters.filter((b: any) => b.team_id === match.team2_id).map((b: any) => ({
        playerId: b.player_id,
        playerName: b.player_name,
        runs: b.runs,
        balls: b.balls,
        fours: b.fours,
        sixes: b.sixes,
        strikeRate: b.strike_rate,
        dismissal: b.dismissal || "not out"
      }));

      // 4. Compose the response object
      return_data.error = false;
      return_data.message = "Scorecard fetched";
      return_data.data = {
        status: match.status === "upcoming" ? "Scheduled" : (match.status === "completed" ? "Completed" : "Live"),
        team1: {
          id: match.team1_id,
          name: match.team1_name,
          code: match.team1_code,
          score: scoreMap[match.team1_id]?.score || null,
          overs: scoreMap[match.team1_id]?.overs || null,
          innings: team1Innings
        },
        team2: {
          id: match.team2_id,
          name: match.team2_name,
          code: match.team2_code,
          score: scoreMap[match.team2_id]?.score || null,
          overs: scoreMap[match.team2_id]?.overs || null,
          innings: team2Innings
        }
      };
      return return_data;
    } catch (err) {
      return_data.error = true;
      return_data.message = "Error fetching scorecard";
      return return_data;
    }
  }
  /**
   * Fetches partnerships for a given match along with team details.
   * Returns an object with team IDs as keys and an array of partnerships as values, including team details.
   */
  async fetchPartnerships(match_id: number) {
    const return_data: returnWithData = { ...returnWithDataDefault };

    try {
      // Fetch partnerships data
      const partnershipsQuery = `
      SELECT 
        p.team_id,
        CONCAT(p1.first_name, ' ', p1.last_name) AS batter1_name,
        CONCAT(p2.first_name, ' ', p2.last_name) AS batter2_name,
        p.runs_scored AS runs,
        p.balls_faced AS balls,
        p.start_over,
        p.end_over
      FROM partnerships p
      JOIN players p1 ON p.batter1_id = p1.id
      JOIN players p2 ON p.batter2_id = p2.id
      WHERE p.match_id = $1
      ORDER BY p.team_id, p.innings_number, p.partnership_number;
    `;

      const partnerships = await this.executeQuery(partnershipsQuery, [match_id]);

      // Fetch team details
      const teamsQuery = `
      SELECT 
        t.id AS team_id,
        t.full_name AS team_name,
        t.short_name AS team_code,
        t.logo_url AS team_logo
      FROM teams t
      WHERE t.id IN (
        SELECT DISTINCT team_id FROM partnerships WHERE match_id = $1
      );
    `;

      const teams = await this.executeQuery(teamsQuery, [match_id]);

      // Map team details by team_id
      const teamDetailsMap = teams.reduce((acc: any, team: any) => {
        acc[team.team_id] = {
          id: team.team_id,
          name: team.team_name,
          code: team.team_code,
          logo: team.team_logo,
        };
        return acc;
      }, {});

      // Group partnerships by team and include team details
      const partnershipsByTeam = partnerships.reduce((acc: any, row: any) => {
        if (!acc[row.team_id]) {
          acc[row.team_id] = {
            teamDetails: teamDetailsMap[row.team_id] || {},
            partnerships: [],
          };
        }

        acc[row.team_id].partnerships.push({
          players: [row.batter1_name, row.batter2_name],
          runs: row.runs,
          balls: row.balls,
          runRate: row.balls > 0 ? row.runs / (row.balls / 6) : 0,
          startOver: row.start_over,
          endOver: row.end_over,
        });
        return acc;
      }, {});

      return_data.error = false;
      return_data.message = "Partnerships and team details fetched successfully";
      return_data.data = partnershipsByTeam;
    } catch (error) {
      console.log('error: ', error);
      return_data.error = true;
      return_data.message = "Error fetching partnerships and team details";
    }

    return return_data;
  }
}
