import {db} from "./db";
import {dbOrganizers} from "./dborganizers";
import {returnWithData, returnWithDataDefault} from "../utils/custom_types";
import {dbTeams} from "./dbteams";
import {map as lodashMap} from "lodash";
import moment from "moment";
import {dbTournamentTeams} from "./dbtournamentteams";

export class dbTournaments extends db {
  constructor() {
    super();
    this.table = "tournaments";
  }

  async fetchSeriesList(series_id: number[]) {
    this.where = ` id IN (${series_id.join(", ")})`;

    return this.select(" id as series_id, title as series_title");
  }

  async addTournament(data: any) {
    // console.log("addTournament");
    let return_data: returnWithData = {...returnWithDataDefault};
    let organizerObj = new dbOrganizers();
    let teamsObj = new dbTeams()

    let team_ids: number[] = data.team_ids;

    let findOrganizerId: any[] = await organizerObj.findOrganizerId(data.player_id);

    console.log("Find Organizer ID :", findOrganizerId);

    let tournament_data: any = {
      title: data.tournament_title,
      start_date: data.start_date,
      end_date: data.end_date,
      location: data.location,
      status: "Scheduled",
      organization_id: findOrganizerId[0].organizer_id,
      win_points: data.win_points,
      super_over_on_tie: data.super_over_on_tie,
      total_teams: team_ids.length
    };

    console.log("tournament Data :", tournament_data);

    let tournament_id: number = await this.insert([tournament_data]);

    console.log("Added Tournament ID :", tournament_id);

    // console.log("Add Tournament Result: ", tournament_id);
    if (!tournament_id || tournament_id <= 0) {
      return_data.message = "Something Broken. Please try again later.";
      return return_data;
    }

    //Add Tournament Teams
    let teams_tournament_data: any[] = [];
    lodashMap(team_ids, (team_id) => {

      console.log("Team ID :", team_id);
      teams_tournament_data.push({
        team_id: team_id,
        tournament_id: tournament_id,
      });
    });

    console.log("Team Tournament Data: ", teams_tournament_data);
    let tournament_teamsObj = new dbTournamentTeams();
    let add_tournament_teams: any = await tournament_teamsObj.insertBulk(teams_tournament_data);

    //Return Teams List, Teams added by the same Organizer
    let organizers_teams_list: any[] = await teamsObj.fetchOrganizersTeams(findOrganizerId[0].organizer_id);

    return_data.data["organizers_teams_list"] = organizers_teams_list;

    return_data.error = false;
    return_data.data["tournament_id"] = tournament_id;
    return_data.message = "Tournament Added Successfully";
    return return_data;
  }

  async fetchOrganizersTournaments(organizer_id: number) {
    let return_data: returnWithData = {...returnWithDataDefault};

    this.where = ` organization_id = ${organizer_id}`;
    this.join = " LEFT JOIN organizations o ON o.id = tournaments.organization_id";
    this.orderBy = " tournaments.created_at DESC";

    let result = await this.select("tournaments.id as tournament_id, organization_id as organizer_id, title as tournament_title, organization_name as organizer_name, location, DATE(start_date) as start_date, DATE(end_date) as end_date, status ");

    if (!result || result.length == 0) {
      return_data.error = false;
      return_data.message = "No Matches Found";
      return return_data;
    }

    for (let i = 0; i < result.length; i++) {
      let element: any = result[i];
      result[i].start_date = moment(element.start_date).format("DD-MM-YYYY, dddd");
      result[i].end_date = moment(element.end_date).format("DD-MM-YYYY, dddd");
    }

    console.log("Result:", result);

    return_data.error = false;
    return_data.message = "Tournaments List Fetches Successsfully";
    return_data.data = result;
    return return_data;
  }

  async fetchTournamentsByStatus(status: string) {
    let return_data: returnWithData = { ...returnWithDataDefault };

    this.where = `tournaments.status = '${status}'`;
    this.join = `
      LEFT JOIN organizations o ON o.id = tournaments.organization_id
      LEFT JOIN (
        SELECT tournament_id, COUNT(*) as matches, 
               COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) as matchesCompleted
        FROM matches
        GROUP BY tournament_id
      ) m ON m.tournament_id = tournaments.id
    `;
    this.orderBy = "tournaments.start_date ASC";

    let result = await this.select(`
      tournaments.id as id, 
      tournaments.title as name, 
      tournaments.type, 
      tournaments.start_date as startDate, 
      tournaments.end_date as endDate, 
      tournaments.location, 
      tournaments.total_teams as teams, 
      tournaments.status, 
      m.matches, 
      m.matchesCompleted, 
      o.organization_name as organizer_name
    `);

    console.log('result: ', result);
    if (!result || result.length === 0) {
      return_data.error = false;
      return_data.message = "No tournaments found for the given status";
      return return_data;
    }

    return_data.error = false;
    return_data.message = "Tournaments fetched successfully";
    return_data.data = result;
    return return_data;
  }
}
