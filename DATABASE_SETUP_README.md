# TracScore Database Setup

This directory contains the database setup script for the TracScore application.

## Quick Start

To set up the entire database in a single run, execute the following command:

### Using psql (Command Line)

```bash
psql -U postgres -d tracScore -f database_setup.sql
```

### Using pgAdmin or Similar GUI Tools

1. Open your PostgreSQL GUI tool
2. Connect to your PostgreSQL server
3. Create a database named `tracScore` (if it doesn't exist)
4. Open the `database_setup.sql` file
5. Execute the entire script

### Using Command Line with Password

```bash
psql -U postgres -h localhost -d tracScore -f database_setup.sql
```

You'll be prompted for the password.

## What This Script Does

The `database_setup.sql` script will:

1. **Drop existing tables** (if they exist) to ensure a clean setup
2. **Create 28 tables** covering all aspects of the TracScore application:
   - **Core Tables**: players, organizations, teams, players_stats
   - **Tournament Tables**: tournaments, tournament_teams, tournament_team_players
   - **Match Tables**: matches, match_scores, ball_by_ball_data, player_scorecards, partnerships
   - **Auction Tables**: auctions, auction_teams, auction_players, auction_bids, auction_events
   - **Additional Tables**: news, predictions, error_logs
3. **Set up foreign key relationships** for data integrity
4. **Create indexes** for optimal query performance
5. **Insert sample data** (optional - can be commented out)

## Database Schema Overview

### Core Entities

- **players**: User accounts and player profiles
- **organizations**: Tournament organizers
- **teams**: Cricket teams
- **players_stats**: Player statistics by format (T20, ODI, Test)

### Tournament Management

- **tournaments**: Tournament details
- **tournament_teams**: Teams participating in tournaments
- **tournament_team_players**: Players in tournament teams

### Match Management

- **matches**: Match details
- **match_scores**: Team scores by innings
- **ball_by_ball_data**: Detailed ball-by-ball records
- **player_scorecards**: Individual player performance
- **partnerships**: Batting partnerships

### Auction System

- **auctions**: Auction events
- **auction_teams**: Teams in auctions with purse details
- **auction_players**: Players available for auction
- **auction_bids**: Bidding history
- **auction_events**: Auction activity log

### Other Features

- **news**: News articles
- **predictions**: Match predictions
- **error_logs**: System error logging

## Prerequisites

- PostgreSQL 12 or higher
- Database named `tracScore` (or modify the script to use your database name)
- Proper user permissions to create tables and indexes

## Configuration

Update your database connection in `src/config/db_connection.ts`:

```typescript
const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'tracScore',
  password: 'your_password',
  port: 5432,
});
```

## Verification

After running the setup script, you can verify the installation:

```sql
-- List all tables
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- Count total tables (should be 28)
SELECT COUNT(*) as total_tables 
FROM information_schema.tables 
WHERE table_schema = 'public';
```

## Troubleshooting

### Error: "database does not exist"
Create the database first:
```bash
createdb -U postgres tracScore
```

### Error: "permission denied"
Ensure your PostgreSQL user has proper permissions:
```sql
GRANT ALL PRIVILEGES ON DATABASE tracScore TO your_username;
```

### Resetting the Database
To completely reset and recreate all tables:
```bash
psql -U postgres -d tracScore -f database_setup.sql
```

The script includes `DROP TABLE IF EXISTS` statements, so it's safe to run multiple times.

## Notes

- The script uses `CASCADE` on foreign key deletes where appropriate
- All timestamps use PostgreSQL's `TIMESTAMP` type with `DEFAULT CURRENT_TIMESTAMP`
- The script includes comprehensive indexes for performance optimization
- A default admin user is created (update the password hash before production use)

## Production Deployment

Before deploying to production:

1. **Update the admin password**: Modify the sample data section with a properly hashed password
2. **Review CASCADE deletes**: Ensure they match your business requirements
3. **Backup**: Always backup your database before running migration scripts
4. **Test**: Run the script in a staging environment first

## Support

For issues or questions, refer to the TracScore documentation or contact the development team.
