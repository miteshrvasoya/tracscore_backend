import { db } from "./db";
import { responseWithData, returnWithData, returnWithDataDefault } from "../utils/custom_types";
import { comparePassword, encryptPassword } from "../utils/functions";

export class dbPlayers extends db {
  constructor() {
    super();
    this.table = "players";
  }

  async userLogin(email: string, password: string) {
    let return_data: returnWithData = { ...returnWithDataDefault };
    this.where = " email = '" + email + "'";
    this.join = " LEFT JOIN organizations o ON o.created_by = players.id"
    this.rpp = 1;
    let result: any[] = await this.select(" players.id as player_id, players.*, o.id as organizer_id ");

    console.log("result : ", result);

    if (result.length == 0 || !result[0].password) {
      return_data.message = "Invalid Email or Password";
      return return_data;
    }

    //Password verification
    let checkPassword = await comparePassword(password, result[0].password);

    //console.log("Check Password result : ", checkPassword);

    if (!checkPassword) {
      return_data.message = "Invalid Email or Password";
      return return_data;
    }

    return_data.error = false;
    return_data.data = result;
    return_data.message = "Logged In Successfully";
    return return_data;
  }

  async userSignup(first_name: string, last_name: string, email: string, password: string, mobile: string) {
    let return_data: returnWithData = { ...returnWithDataDefault };

    //Check if user already exist
    let user_info: any = await this.fetchPlayer(email);

    if (user_info && user_info.length > 0) {
      return_data.message = "User already exists";
      return return_data;
    }

    let hashedPassword: string = await encryptPassword(password);
    let player_id: number = await this.insert([{ first_name, last_name, email, password: hashedPassword, mobile }]);
    //console.log("result : ", result);

    if (!player_id || player_id <= 0) {
      return_data.message = "Something went wrong, Please try again.";
      return return_data;
    }

    let fetchUserData: returnWithData = await this.userLogin(email, password);
    //console.log("fetchUserData: ", fetchUserData);

    if (!fetchUserData || fetchUserData.error) {
      return_data.message = "Something went wrong, Please try again.";
      return return_data;
    }

    return_data.error = false;
    return_data.message = "Signup Successfully";
    return_data.data = fetchUserData.data;
    return return_data;
  }


  //Fetch Player from email
  fetchPlayer(email: string) {
    this.where = " email = '" + email + "'";
    this.rpp = 1;

    return this.select();
  }

  async selectAllPlayers(fields: string = "*") {
    return this.select(fields);
  }

  async topBatters() {
    this.join = " LEFT JOIN player_stats ps ON ps.player_id = players.id";
    this.rpp = 10;
    this.orderBy = " ps.total_runs_scored DESC";

    return this.select();
  }

  async updatePlayingDetails(playing_details_data: any) {
    let return_data: returnWithData = { ...returnWithDataDefault };
    console.log(playing_details_data);

    let data = {
      batting_hand: playing_details_data.batting_hand,
      batting_order: playing_details_data.batting_order,
      batting_approach: playing_details_data.batting_approach,
      bowling_hand: playing_details_data.bowling_hand,
      bowling_style: playing_details_data.bowling_style,
      field_position: playing_details_data.field_position,
      is_profile_completed: true
    }

    this.where = " WHERE id = " + playing_details_data.player_id;
    let updateData: any = await this.update(data);

    if (!updateData) {
      return_data.message = "Something went wrong, Please try again.";
      return return_data;
    }

    return_data.error = false;
    return_data.message = "Profile Updated Successfully";
    return return_data;
  }

  async getPlayerProfile(player_id: number) {
    console.log("Fetching Player Profile...");
    let return_data: returnWithData = { ...returnWithDataDefault };

    try {
        // Fetch player details
        const playerQuery = `
            SELECT p.first_name, p.last_name, p.batting_hand, p.bowling_hand, p.batting_order, 
                   p.batting_approach, p.created_at, p.email, p.mobile, p.field_position,
                   p.profile_picture
            FROM players p
            WHERE p.id = $1
        `;
        const playerData = await this.executeQuery(playerQuery, [player_id]);

        if (playerData.length === 0) {
            return_data.message = 'Player not found';
            return return_data;
        }

        // Fetch player statistics
        const statsQuery = `
            SELECT format, total_matches, total_innings, total_runs, highest_score, 
                   batting_average, strike_rate, hundreds, fifties, fours, sixes,
                   total_wickets, best_bowling, bowling_average, economy_rate, five_wicket_hauls,
                   catches, stumpings
            FROM players_stats
            WHERE player_id = $1
        `;
        const result = await this.executeQuery(statsQuery, [player_id]);

        // Transform stats result into an object grouped by format
        const statsData: any = {};
        result.forEach((row: any) => {
            statsData[row.format] = {
                total_matches: row.total_matches,
                total_innings: row.total_innings,
                total_runs: row.total_runs,
                highest_score: row.highest_score,
                batting_average: row.batting_average,
                strike_rate: row.strike_rate,
                hundreds: row.hundreds,
                fifties: row.fifties,
                fours: row.fours,
                sixes: row.sixes,
                total_wickets: row.total_wickets,
                best_bowling: row.best_bowling,
                bowling_average: row.bowling_average,
                economy_rate: row.economy_rate,
                five_wicket_hauls: row.five_wicket_hauls,
                catches: row.catches,
                stumpings: row.stumpings
            };
        });

        return_data.data = {
            player: playerData[0],
            stats: statsData
        };
        return_data.message = "Player's Profile Fetched Successfully";
        return_data.error = false;
        return return_data;
    } catch (error) {
        console.error('Error fetching player profile:', error);
        return_data.message = 'Something went wrong, please try again';
        return return_data;
    }
}

}
