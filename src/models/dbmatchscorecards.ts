import { db } from "./db";
import { returnWithData, returnWithDataDefault } from "../utils/custom_types";
import { groupBy as lodash_groupBy, map as lodash_map, sumBy as lodash_sumBy, uniq as lodash_uniq, keyBy as lodash_keyBy } from "lodash";
import { dbMatches } from "./dbmatches";
import { dbTeams } from "./dbteams";

export class dbMatchScorecards extends db {
  constructor() {
    super();
    this.table = "match_scorecards";
  }

  async fetchMatchScorecard(match_id: number) {
    console.log("Fetching Match Scorecard");
    let return_data: returnWithData = { ...returnWithDataDefault };

    this.where = ` match_id = ${match_id}`;
    this.join = ' LEFT JOIN players ON match_scorecards.player_id = players.id';
    this.orderBy = " batting_position ASC";
    let battingRawData = await this.select(" match_id, CONCAT(first_name, \' \', last_name) as player_name, player_id, team_id, runs_scored as runs, balls_faced as balls, fours, sixes, strike_rate, is_out ");

    if (!battingRawData || battingRawData.length <= 0) {
      return_data.error = false;
      return_data.message = "No Batting Data Found";
      return return_data;
    }

    const battingGroupedData = lodash_groupBy(battingRawData, 'team_id');

    const battingData = lodash_map(battingGroupedData, (batting_data, team_id) => {
      const totalRuns = lodash_sumBy(batting_data, 'runs');
      const totalWickets = lodash_sumBy(batting_data, player => player.is_out ? 1 : 0);
      return {
        team_id: Number(team_id), // Convert over from string to number
        batting_data: batting_data.map(b => b), // Extract the 'ball' values
        total_runs: totalRuns,
        total_wickets: totalWickets,
      }
    }
    );

    this.where = ` match_id = ${match_id} AND overs_bowled > 0`;
    this.join = ' LEFT JOIN players ON match_scorecards.player_id = players.id';
    let bowlingRawData = await this.select(" match_id, player_id, CONCAT(first_name, \' \', last_name) as player_name, team_id, overs_bowled as overs, runs_conceded as runs, wickets_taken as wickets, maidens_bowled as maidens, bowling_economy as economy ");

    if (!bowlingRawData || bowlingRawData.length <= 0) {
      return_data.error = false;
      return_data.message = "No Batting Data Found";
      return return_data;
    }

    const bowlingGroupedData = lodash_groupBy(bowlingRawData, 'team_id');

    const bowlingData = lodash_map(bowlingGroupedData, (bowling_data, team_id) => {
      return {
        team_id: Number(team_id), // Convert over from string to number
        bowling_data: bowling_data.map(b => b) // Extract the 'ball' values
      }
    }
    );

    // Fetch Team Names
    const teamIds = lodash_uniq(battingData.map(data => data.team_id));
    this.where = ` id IN (${teamIds.join(',')})`;
    let teamsObj = new dbTeams();
    let teamRawData = await teamsObj.fetchTeamsList(teamIds);
    const teams = lodash_keyBy(teamRawData, 'team_id');

    // Combine Data
    const combinedData = battingData.map((battingTeam) => {
      const opponentBowling = bowlingData.find(bowlingTeam => bowlingTeam.team_id !== battingTeam.team_id);

      return {
        match_id: battingTeam.batting_data[0].match_id, // Assumed all players belong to the same match
        batting_team: {
          team_id: battingTeam.team_id,
          team_full_name: teams[battingTeam.team_id]?.full_name || "Unknown Team",
          team_short_name: teams[battingTeam.team_id]?.short_name || "Unknown Team",
          total_runs: battingTeam.total_runs,
          total_wickets: battingTeam.total_wickets,
          batting_data: battingTeam.batting_data
        },
        bowling_team: {
          team_id: opponentBowling?.team_id,
          team_full_name: opponentBowling ? teams[opponentBowling.team_id]?.full_name || "Unknown Team" : null,
          team_short_name: opponentBowling ? teams[opponentBowling.team_id]?.short_name || "Unknown Team" : null,
          bowling_data: opponentBowling?.bowling_data
        }
      };
    });

    // Merge batting data with the corresponding team's bowling data
    // const combinedData = battingData.map((battingTeam) => {
    //   const opponentBowling = bowlingData.find(bowlingTeam => bowlingTeam.team_id !== battingTeam.team_id);

    //   return {
    //     match_id: battingTeam.batting_data[0].match_id, // Assumed all players belong to the same match
    //     batting_team_id: battingTeam.team_id,
    //     batting_data: battingTeam.batting_data,
    //     bowling_team_id: opponentBowling?.team_id,
    //     bowling_data: opponentBowling?.bowling_data
    //   };
    // });

    // console.log("Combined Data: ", combinedData);

    return_data.error = false;
    return_data.message = "Scorecard Overs Summary Fetched";
    return_data.data = combinedData;
    return return_data;
  }
}
