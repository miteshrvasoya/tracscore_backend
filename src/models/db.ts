import { PoolClient, QueryResult } from "pg";
import { getConnection } from "../config/db_connection";

export class db {

  public table: string = "";
  public rpp: number = 20;
  public page: number = 0;
  public offset: number = this.rpp * (this.page - 1);
  public where: string = "";
  public join: string = "";
  public groupBy: string = "";
  public orderBy: string = "";

  constructor() {
  }

  async executeQuery(query: string, params: any[] = []): Promise<any> {
    const client = await getConnection();
    let result: any = null;
    
    try {
      
      params = !params ? [] : params;
      // console.log("query :", query, "Params: ", params);

      try {
        result = await client.query(query, params); // <-- Ensure params is passed
      } catch (err) {
        console.error('Error executing query:', err);
        throw err;
      }

      switch (result.command) {
        case "SELECT":
          return result.rows;
        case "INSERT":
          return result.rows[0]?.id;
        case "UPDATE":
          return result.rowCount;
        case "DELETE":
          return result.rowCount;
        default:
          return result;
      }
    } finally {
      client.release();
    }
  }


  async beginTransaction(): Promise<PoolClient> {
    const client = await getConnection();
    await client.query('BEGIN');
    return client;
  }

  async commitTransaction(client: PoolClient) {
    await client.query('COMMIT');
    client.release();
  }

  async rollbackTransaction(client: PoolClient) {
    await client.query('ROLLBACK');
    client.release();
  }

  async logError(errorMessage: string): Promise<void> {
    const client = await getConnection();
    const logQuery = 'INSERT INTO error_logs (error_message) VALUES ($1)';
    await client.query(logQuery, [errorMessage]);
    client.release();
  }

  //Written Basic Select, Update & Delete Queries
  async select(fields: string = "*") {

    let query: string = "SELECT " + fields + " FROM " + this.table;
    // console.log('query: ', query);

    if (this.join != "") query += this.join;
    if (this.where != "") query += " WHERE " + this.where;
    if (this.groupBy != "") query += " GROUP BY " + this.groupBy;
    if (this.orderBy != "") query += " ORDER BY " + this.orderBy;
    if (this.rpp > 0) query += " LIMIT " + this.rpp;
    if (this.rpp > 0 && this.offset > 0) query += " OFFSET " + this.offset;

    // console.log("Query: ", query);

    return this.executeQuery(query);
  }

async insert(data: any[]) {
  if (!data.length) throw new Error("No data provided for insert.");

  const columns = Object.keys(data[0]);
  const valuesList: string[] = [];

  for (const row of data) {
    const formattedValues = columns.map(col => {
      const val = row[col];

      if (val === null || val === undefined) return 'NULL';
      if (typeof val === 'number' || typeof val === 'boolean') return val.toString();
      if (typeof val === 'string') return `'${val.replace(/'/g, "''")}'`; // escape single quotes

      return `'${JSON.stringify(val).replace(/'/g, "''")}'`; // serialize object/array safely
    });

    valuesList.push(`(${formattedValues.join(", ")})`);
  }

  const query = `INSERT INTO ${this.table} (${columns.join(", ")}) VALUES ${valuesList.join(", ")} RETURNING id`;

  console.log("Query: ", query);
  return await this.executeQuery(query);
}

  async insertBulk(data: any[]) {
    let columns: string[] = Object.keys(data[0]);

    let query: string = "INSERT INTO " + this.table + " (" + columns.join(", ") + ") VALUES ";

    for (let i = 0; i < data.length; i++) {
      let element: any = data[i];

      let element_values = Object.values(element);

      query += " ('" + element_values.join("', '") + "')" + ((i !== data.length - 1) ? "," : " returning *");
    }

    return await this.executeQuery(query);
  }

  async update(data: any) {
    // Get the columns to update
    let columns: string[] = Object.keys(data);
    let values: any[] = Object.values(data);

    // Start building the query
    let query: string = `UPDATE ${this.table} SET `;

    // Create the SET part of the query
    let setClause: string[] = columns.map((column, index) => {
      return `${column} = '${values[index]}'`;
    });

    // Add SET clause to the query
    query += setClause.join(", ");

    // Add WHERE clause (Condition)
    query += this.where;

    // Execute the query
    return this.executeQuery(query);
  }

  async delete() {
    // Start building the query
    let query: string = `DELETE FROM ${this.table}`;

    // Add WHERE clause (Condition)
    if (this.where != "") {
      query += " WHERE " + this.where;
    } else {
      throw new Error("DELETE operation requires WHERE clause for safety");
    }

    // Execute the query
    return this.executeQuery(query);
  }
}
