import {db} from "./db";

export class dbTournamentTeams extends db {
  constructor() {
    super();
    this.table = "tournament_teams";
  }

  async fetchTournamentTeamsList(tournament_id: number[]) {
    console.log("Tournament IDs: ", tournament_id);
    this.where = ` tournament_id IN (${tournament_id.join(", ")})`;
    this.join = ` INNER JOIN teams ON teams.id = team_id`;

    return await this.select(" tournament_id, teams.*");
  }
}
