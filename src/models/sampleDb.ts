import {db} from "./db";

export class sampleDb extends db {
  constructor() {
    super();
    this.table = "Table Name";
  }
}
