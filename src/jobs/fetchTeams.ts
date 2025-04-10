import axios from "axios";
import {dbTeams} from "../models/dbteams";

const API_KEY = "e09b1921-5c1f-4d1b-bfdc-3958efae1e55";
const API_URL = `https://api.cricapi.com/v1/countries?apikey=${API_KEY}&offset=`;


const fetchTeams = async () => {
  try {
    let offset = 241;
    let totalRecords = 0;
    let NoOfRecordsFound = 0;
    do {
      console.log("📡 Fetching teams from CricAPI...");

      console.log("Offset: ", offset);

      const response = await axios.get(API_URL + offset);
      const data = response.data;

      console.log("Data : ", data);

      if (data.status !== "success") {
        console.error("❌ CricAPI request failed:", data);
        return;
      }

      let teamsobj = new dbTeams();
      for (const country of data.data) {
        await teamsobj.addNewTeams([{
          team_full_name: country.id,
          team_short_name: country.name.replace(/'/g, "''"),
          logo_url: country.genericFlag,
          organizer_id: 1, // Default organization
          foundation_year: 1900,
          created_by: 1,
        }]);
      }

      console.log("✅ All teams inserted successfully!");
    } while (offset+NoOfRecordsFound < totalRecords);

  } catch (error) {
    console.error("❌ Error fetching teams:", error);
  }
};

// Run the function
fetchTeams();
