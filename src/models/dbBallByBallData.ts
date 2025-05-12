import { db } from "./db";
import { returnWithData, returnWithDataDefault } from "../utils/custom_types";
import { groupBy as lodash_groupBy, map as lodash_map, findIndex as lodash_findIndex } from "lodash";
import { addToStream, getKey, readFromStream, setKey } from "./redis";
import { getRedisClient } from "../config/redis_connection";
import { io } from "../config/socket_connection";
import { geminiLibrary } from "../utils/geminiLibrary";
import { dbPlayers } from "./dbplayers";

export class dbBallByBallData extends db {
  // Stream key prefix
  private stream_prefix = 'stream:match:';

  constructor() {
    super();
    this.table = "ball_by_ball_data";
  }

  async fetchMatchCommentary(match_id: string) {
    let return_data: returnWithData = { ...returnWithDataDefault };

    this.where = ` match_id = ${match_id}`;
    this.orderBy = " id DESC";
    let commentaryData = await this.select(" * ");

    if (!commentaryData || commentaryData.length <= 0) {
      return_data.data = [];
      return_data.error = false;
      return_data.message = "No Matches Found";
      return return_data;
    }

    // Collect unique player IDs for batch fetching
    const playerIds = new Set<number>();
    commentaryData.forEach((item: any) => {
      if (item.batter_id) playerIds.add(Number(item.batter_id));
      if (item.nonstriker_id) playerIds.add(Number(item.nonstriker_id));
      if (item.bowler_id) playerIds.add(Number(item.bowler_id));
      if (item.fielder_id) playerIds.add(Number(item.fielder_id));
    });

    let playersObj = new dbPlayers();
    playersObj.where = ` id IN (${Array.from(playerIds).join(",")})`;
    let fields = " id as player_id, CONCAT(first_name, ' ', last_name) as player_name ";
    let players_data = await playersObj.selectAllPlayers(fields);

    // Create a map for quick lookup
    const playerMap: Record<number, string> = {};
    players_data.forEach((p: any) => {
      playerMap[p.player_id] = p.player_name;
    });

    
    // Attach player names to commentary data
    commentaryData = commentaryData.map((item: any) => ({
      ...item,
      batter_name: playerMap[item.batter_id] || "",
      nonstriker_name: playerMap[item.nonstriker_id] || "",
      bowler_name: playerMap[item.bowler_id] || "",
      fielder_name: item.fielder_id ? (playerMap[item.fielder_id] || "") : "",
    }));

    return_data.error = false;
    return_data.message = "Commentary Fetched";
    return_data.data = commentaryData;
    return return_data;
  }

  async fetchMatchHighlights(match_id: number) {
    let return_data: returnWithData = { ...returnWithDataDefault };

    this.where = ` match_id = ${match_id} AND (extra_type <> 'No Extra' OR  four = true OR six = true)`;
    this.orderBy = " id DESC";
    let commentaryData = await this.select(" * ");

    if (!commentaryData || commentaryData.length <= 0) {
      return_data.data = [];
      return_data.error = false;
      return_data.message = "No Matches Found";
      return return_data;
    }

    return_data.error = false;
    return_data.message = "Scorecard highlights Fetched";
    return_data.data = commentaryData;
    return return_data;
  }

  async fetchMatchOvers(match_id: number) {
    console.log("Fetch Match Overs");
    let return_data: returnWithData = { ...returnWithDataDefault };

    this.where = ` match_id = ${match_id}`;
    this.orderBy = " id DESC";
    let oversData = await this.select(" over, ball_number, runs+extra_runs as runs, extra_type, wicket, four, six ");

    if (!oversData || oversData.length <= 0) {
      return_data.error = false;
      return_data.message = "No Matches Found";
      return return_data;
    }

    const groupedData = lodash_groupBy(oversData, 'over');

    const oversResult = lodash_map(groupedData, (balls, over) => ({
      over: Number(over), // Convert over from string to number
      over_data: balls.map(b => b.ball_number + (b.extra_type != "No Extra" ? "-" + b.extra_type : "")) // Extract the 'ball' values
    }));


    return_data.error = false;
    return_data.message = "Scorecard Overs Summary Fetched";
    return_data.data = oversResult;
    return return_data;
  }

  async addBallByBallData(match_id: number, organizer_id: number, tournament_id: number, ball_data: any) {
    const streamKey = `stream:match:${match_id}`;
    const cacheKey = `cache:match:${match_id}:scorecard`;

    let new_data: any = {
      batter_id: ball_data.batter_id.toString(),
      nonstriker_id: ball_data.nonstriker_id.toString(),
      inning_no: ball_data.inning_no.toString(),
      over: ball_data.over.toString(),
      ball_number: ball_data.ball_number.toString(),
      bowler_id: ball_data.bowler_id.toString(),
      runs: ball_data.runs.toString(),
      extra_type: ball_data.extra_type.toString(),
      extra_runs: ball_data.extra_runs.toString(),
      delivery_type: ball_data.delivery_type.toString(),
      shot_type: ball_data.shot_type.toString(),
      fielder_id: ball_data.fielder_id.toString(),
      wicket: ball_data.wicket.toString(),
      bowl_speed: ball_data.bowl_speed.toString(),
      four: ball_data.four.toString(),
      six: ball_data.six.toString(),
    };

    let batter_id: number = ball_data.batter_id;
    let nonstriker_id: number = ball_data.nonstriker_id;
    let bowler_id: number = ball_data.bowler_id;
    let fielder_id: number = ball_data.fielder_id;


    //Fetch players Data
    let playersObj = new dbPlayers();
    playersObj.where = ` id IN (${batter_id}, ${nonstriker_id}, ${bowler_id}` + (fielder_id > 0 ? `,  + ${fielder_id}` : "") + ")";
    let fields: string = " id as player_id, CONCAT(first_name, ' ', last_name) as player_name ";
    let players_data = await playersObj.selectAllPlayers(fields);

    let batter_id_index: number = lodash_findIndex(players_data, { player_id: batter_id });
    let nonstriker_id_index: number = lodash_findIndex(players_data, { player_id: nonstriker_id });
    let bowler_id_index: number = lodash_findIndex(players_data, { player_id: bowler_id });
    let fielder_id_index: number = lodash_findIndex(players_data, { player_id: fielder_id });

    new_data = {
      ...new_data,
      batter_name: players_data[batter_id_index].player_name,
      bowler_name: players_data[bowler_id_index].player_name,
      fielder_name: players_data[fielder_id_index].player_name,
      nonstriker_name: players_data[nonstriker_id_index].player_name,
    }

    console.log("players_data: ", players_data);

    // Add ball data to the Redis Stream
    // let addStreamResult = await addToStream(streamKey, new_data);


    // Optionally update the cached scorecard
    // let currentScorecard: any = await getKey(cacheKey);
    // if (!currentScorecard) currentScorecard = { runs: 0, wickets: 0, overs: 0 };
    //
    // console.log("Current Scorecard: ", currentScorecard);
    //
    // currentScorecard.runs += ball_data.runs;
    // currentScorecard.overs = ball_data.over;
    // if (ball_data.wicket) currentScorecard.wickets += 1;
    //
    // await setKey(cacheKey, currentScorecard);
    // console.log(`Updated live scorecard in Redis:`, currentScorecard);

    // console.log("Add Stream Data Result:", addStreamResult);

    //Generate Commentary Using Gemini
    let geminiLibraryObj = new geminiLibrary();
    let commentary = await geminiLibraryObj.generateCommentary(new_data);

    new_data = {
      ...new_data,
      commentary: commentary
    }

    // console.log("Match ID:", match_id);
    console.log("io:", new_data);
    //Send updated date
    io.to(String(match_id)).emit('scoreUpdate', new_data);

    if (ball_data.ball_number == 6 && ball_data.is_over_completed) await this.flushStreamToDB(match_id);

    return true;
  }

  // Function to flush Redis Stream to DB at the end of an over
  async flushStreamToDB(match_id: number) {
    const streamKey = `${this.stream_prefix}${match_id}`;
    try {
      // Read all entries from the stream
      const redisData: any = await readFromStream(streamKey);

      console.log("Redis Data :", redisData);
      if (redisData.length === 0) {
        console.log(`No data to flush for match: ${match_id}`);
        return;
      }

      let formattedRedisData = lodash_map(redisData.messages, (data) => {
        console.log("Data :", data);
        return { ...data.message, match_id: redisData?.name.split(":")[2] }
      });

      console.log("formattedRedisData: ", formattedRedisData);
      let addDataInDB = await this.insertBulk(formattedRedisData);

      console.log("addDataInDB:", addDataInDB);

      // Clear the stream after flushing
      const redisClient = getRedisClient();
      await redisClient.del(streamKey);
      console.log(`Cleared stream data for match: ${match_id}`);
    } catch (err) {
      console.error('Error flushing Redis stream to DB:', err);
      throw err;
    }
  };

  // Controller function to fetch and format commentary for frontend
  async fetchFormattedCommentary(match_id: number) {
    const result = await this.fetchMatchCommentary(match_id.toString());

    // If no data, return empty commentary and default status
    if (!result.data || result.data.length === 0) {
      return {
        error: false,
        message: "No commentary data available",
        commentary: [],
        match_status: "No Data",
      };
    };

    // Map backend data to frontend expected structure
    const formatted = result.data.map((item: any) => {
      // Determine ballType
      let ballType = "Normal";
      if (item.wicket) {
      ballType = "Wicket";
      } else if (item.extra_type && item.extra_type !== "No Extra") {
      ballType = item.extra_type;
      }

      return {
      over: item.over + "." + item.ball_number,
      bowler: item.bowler_name || item.bowler || "",
      batter: item.batter_name || item.batter || "",
      fielder: item.fielder_name || item.fielder || "",
      non_striker: item.nonstriker_name || item.nonstriker || "",
      text: item.commentary || "",
      isHighlight: !!(item.four || item.six || item.wicket),
      ballType,
      is_wicket: item.wicket || false,
      wicket_type: item.wicket_type || "no_wicket",
      is_four: item.four || false,
      is_six: item.six || false,
      isNew: false,
      };
    });

    // You can customize match_status logic as needed
    const match_status = result.data[0]?.match_status || "In Progress";

    return {
      error: false,
      message: "Commentary fetched successfully",
      data: {
        commentary: formatted,
        match_status,
      }
    };
  }
}
