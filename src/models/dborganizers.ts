import {db} from "./db";

export class dbOrganizers extends db {
  constructor() {
    super();
    this.table = "organizations";
  }


  async findOrganizerId(created_by_id: number) {
    this.where = ` created_by = ${created_by_id}`;
    return await this.select(" id as organizer_id, organization_name");
  }
}
