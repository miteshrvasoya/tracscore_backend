import {db} from "./db";

export class dbTeams extends db {
  constructor() {
    super();
    this.table = "teams";
  }

  async fetchTeamsList(teams_id: number[]) {
    this.where = ` id IN (${teams_id.join(", ")})`;

    return this.select(" id as team_id, short_name, full_name, logo_url, team_captain");
  }

  async fetchOrganizersTeams(organizer_id: number) {
    this.where = ` organization_id = ${organizer_id}`;
    return this.select(" id as team_id, short_name, full_name, logo_url, created_by as organizer_id");
  }

  async addNewTeams(newTeamData: any[]) {
    console.log("New Team Data:", newTeamData);
    let data = {
      full_name: newTeamData[0].team_full_name,
      short_name: newTeamData[0].team_short_name,
      founded_year: newTeamData[0].foundation_year,
      organization_id: newTeamData[0].organizer_id,
      logo_url: newTeamData[0].logo_url,
    };

    return await this.insert([data]);
  }

  // Find a team by code or name
  async findByCodeOrName(code: string, name: string) {
    console.log('code: ', code);
    console.log('name: ', name);
    this.where = `short_name ILIKE '${code}' OR full_name ILIKE '${name}'`;
    const result = await this.select("id, full_name, short_name");
    return result && result[0] ? result[0] : null;
  }
}
