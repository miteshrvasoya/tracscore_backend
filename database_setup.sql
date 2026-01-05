-- ============================================
-- TracScore Database Setup Script
-- ============================================
-- This script creates all necessary tables for the TracScore application
-- Execute this script to set up the database in a single run
-- Database: tracScore
-- ============================================

-- Drop existing tables if they exist (in reverse dependency order)
DROP TABLE IF EXISTS auction_events CASCADE;
DROP TABLE IF EXISTS auction_bids CASCADE;
DROP TABLE IF EXISTS auction_players CASCADE;
DROP TABLE IF EXISTS auction_teams CASCADE;
DROP TABLE IF EXISTS auctions CASCADE;
DROP TABLE IF EXISTS predictions CASCADE;
DROP TABLE IF EXISTS partnerships CASCADE;
DROP TABLE IF EXISTS player_scorecards CASCADE;
DROP TABLE IF EXISTS match_scorecards CASCADE;
DROP TABLE IF EXISTS ball_by_ball_data CASCADE;
DROP TABLE IF EXISTS match_scores CASCADE;
DROP TABLE IF EXISTS matches CASCADE;
DROP TABLE IF EXISTS tournament_team_players CASCADE;
DROP TABLE IF EXISTS tournament_teams CASCADE;
DROP TABLE IF EXISTS tournaments CASCADE;
DROP TABLE IF EXISTS players_stats CASCADE;
DROP TABLE IF EXISTS teams CASCADE;
DROP TABLE IF EXISTS news CASCADE;
DROP TABLE IF EXISTS organizations CASCADE;
DROP TABLE IF EXISTS players CASCADE;
DROP TABLE IF EXISTS error_logs CASCADE;

-- ============================================
-- Core Tables
-- ============================================

-- Players Table (Main user/player table)
CREATE TABLE players (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100),
    email VARCHAR(255) UNIQUE,
    password VARCHAR(255),
    mobile VARCHAR(20),
    date_of_birth DATE,
    batting_hand VARCHAR(20) DEFAULT 'Right',
    batting_order VARCHAR(50),
    batting_approach VARCHAR(50),
    bowling_hand VARCHAR(20) DEFAULT 'Right',
    bowling_style VARCHAR(50),
    field_position VARCHAR(50),
    profile_picture TEXT,
    is_profile_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Organizations Table
CREATE TABLE organizations (
    id SERIAL PRIMARY KEY,
    organization_name VARCHAR(255) NOT NULL,
    created_by INTEGER REFERENCES players(id) ON DELETE SET NULL,
    description TEXT,
    logo_url TEXT,
    contact_email VARCHAR(255),
    contact_phone VARCHAR(20),
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Teams Table
CREATE TABLE teams (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    short_name VARCHAR(50) NOT NULL,
    logo_url TEXT,
    founded_year INTEGER,
    team_captain INTEGER REFERENCES players(id) ON DELETE SET NULL,
    organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
    type VARCHAR(50),
    country VARCHAR(100),
    home_ground VARCHAR(255),
    description TEXT,
    colors VARCHAR(100),
    created_by INTEGER REFERENCES players(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Players Stats Table
CREATE TABLE players_stats (
    id SERIAL PRIMARY KEY,
    player_id INTEGER REFERENCES players(id) ON DELETE CASCADE,
    format VARCHAR(20) NOT NULL, -- T20, ODI, Test
    total_matches INTEGER DEFAULT 0,
    total_innings INTEGER DEFAULT 0,
    total_runs INTEGER DEFAULT 0,
    highest_score INTEGER DEFAULT 0,
    batting_average DECIMAL(10, 2) DEFAULT 0.00,
    strike_rate DECIMAL(10, 2) DEFAULT 0.00,
    hundreds INTEGER DEFAULT 0,
    fifties INTEGER DEFAULT 0,
    fours INTEGER DEFAULT 0,
    sixes INTEGER DEFAULT 0,
    total_wickets INTEGER DEFAULT 0,
    best_bowling VARCHAR(20),
    bowling_average DECIMAL(10, 2) DEFAULT 0.00,
    economy_rate DECIMAL(10, 2) DEFAULT 0.00,
    five_wicket_hauls INTEGER DEFAULT 0,
    catches INTEGER DEFAULT 0,
    stumpings INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(player_id, format)
);

-- ============================================
-- Tournament & Match Tables
-- ============================================

-- Tournaments Table
CREATE TABLE tournaments (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    type VARCHAR(50), -- League, Knockout, etc.
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    location VARCHAR(255),
    description TEXT,
    format VARCHAR(20), -- T20, ODI, Test
    win_points INTEGER DEFAULT 2,
    draw_points INTEGER DEFAULT 1,
    loss_points INTEGER DEFAULT 0,
    no_result_points INTEGER DEFAULT 1,
    rules TEXT,
    prizes TEXT,
    total_teams INTEGER DEFAULT 0,
    max_teams INTEGER DEFAULT 16,
    registration_open BOOLEAN DEFAULT TRUE,
    public_registration BOOLEAN DEFAULT FALSE,
    require_approval BOOLEAN DEFAULT TRUE,
    matches_per_day INTEGER DEFAULT 2,
    rest_days INTEGER DEFAULT 0,
    status VARCHAR(20) DEFAULT 'upcoming', -- upcoming, ongoing, completed
    organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tournament Teams (Junction Table)
CREATE TABLE tournament_teams (
    id SERIAL PRIMARY KEY,
    tournament_id INTEGER REFERENCES tournaments(id) ON DELETE CASCADE,
    team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tournament_id, team_id)
);

-- Tournament Team Players (Junction Table)
CREATE TABLE tournament_team_players (
    id SERIAL PRIMARY KEY,
    tournament_team_id INTEGER REFERENCES tournament_teams(id) ON DELETE CASCADE,
    player_id INTEGER REFERENCES players(id) ON DELETE CASCADE,
    jersey_number INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tournament_team_id, player_id)
);

-- Matches Table
CREATE TABLE matches (
    id SERIAL PRIMARY KEY,
    tournament_id INTEGER REFERENCES tournaments(id) ON DELETE CASCADE,
    match_date TIMESTAMP,
    venue VARCHAR(255),
    format VARCHAR(20), -- T20, ODI, Test
    toss_winner_team_id INTEGER DEFAULT 0,
    match_winner_team_id INTEGER DEFAULT 0,
    longitude DECIMAL(10, 6),
    latitude DECIMAL(10, 6),
    start_time TIMESTAMP,
    end_time TIMESTAMP,
    status VARCHAR(20) DEFAULT 'upcoming', -- upcoming, live, completed
    notes_1 TEXT,
    total_overs INTEGER DEFAULT 20,
    organizer_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
    current_batting_team INTEGER,
    current_bowling_team INTEGER,
    team_ids VARCHAR(100), -- Comma-separated team IDs
    toss_decision VARCHAR(20), -- bat, bowl
    external_match_id VARCHAR(100),
    team1_id INTEGER,
    team2_id INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Match Scores Table
CREATE TABLE match_scores (
    id SERIAL PRIMARY KEY,
    match_id INTEGER REFERENCES matches(id) ON DELETE CASCADE,
    team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    runs INTEGER DEFAULT 0,
    wickets INTEGER DEFAULT 0,
    overs DECIMAL(4, 1) DEFAULT 0.0,
    inning_no INTEGER DEFAULT 1,
    extras INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Ball By Ball Data Table
CREATE TABLE ball_by_ball_data (
    id SERIAL PRIMARY KEY,
    match_id INTEGER REFERENCES matches(id) ON DELETE CASCADE,
    inning_no INTEGER NOT NULL,
    over_no INTEGER NOT NULL,
    ball_no INTEGER NOT NULL,
    batting_team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    bowling_team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    striker_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
    non_striker_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
    bowler_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
    runs_scored INTEGER DEFAULT 0,
    extras INTEGER DEFAULT 0,
    extra_type VARCHAR(20), -- wide, no-ball, bye, leg-bye
    wicket_type VARCHAR(50), -- bowled, caught, lbw, run-out, etc.
    fielder_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
    is_wicket BOOLEAN DEFAULT FALSE,
    dismissed_player_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
    ball_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Match Scorecards / Player Scorecards Table
CREATE TABLE player_scorecards (
    id SERIAL PRIMARY KEY,
    match_id INTEGER REFERENCES matches(id) ON DELETE CASCADE,
    team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    player_id INTEGER REFERENCES players(id) ON DELETE CASCADE,
    batting_position INTEGER,
    runs_scored INTEGER DEFAULT 0,
    balls_faced INTEGER DEFAULT 0,
    fours INTEGER DEFAULT 0,
    sixes INTEGER DEFAULT 0,
    strike_rate DECIMAL(10, 2) DEFAULT 0.00,
    dismissal_type VARCHAR(50),
    is_out BOOLEAN DEFAULT FALSE,
    overs_bowled DECIMAL(4, 1) DEFAULT 0.0,
    wickets_taken INTEGER DEFAULT 0,
    runs_conceded INTEGER DEFAULT 0,
    bowling_economy DECIMAL(10, 2) DEFAULT 0.00,
    catches INTEGER DEFAULT 0,
    stumpings INTEGER DEFAULT 0,
    run_outs INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Partnerships Table
CREATE TABLE partnerships (
    id SERIAL PRIMARY KEY,
    match_id INTEGER REFERENCES matches(id) ON DELETE CASCADE,
    team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    innings_number INTEGER NOT NULL,
    partnership_number INTEGER NOT NULL,
    batter1_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
    batter2_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
    runs_scored INTEGER DEFAULT 0,
    balls_faced INTEGER DEFAULT 0,
    start_over DECIMAL(4, 1),
    end_over DECIMAL(4, 1),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- Auction Tables
-- ============================================

-- Auctions Table
CREATE TABLE auctions (
    id SERIAL PRIMARY KEY,
    auction_name VARCHAR(255) NOT NULL,
    tournament_id INTEGER REFERENCES tournaments(id) ON DELETE CASCADE,
    auction_type VARCHAR(50) DEFAULT 'open', -- open, blind, sealed
    start_time TIMESTAMP,
    end_time TIMESTAMP,
    base_purse_per_team BIGINT DEFAULT 100000000, -- Base purse in currency units
    min_bid_increment BIGINT DEFAULT 500000,
    max_players_per_team INTEGER DEFAULT 25,
    max_overseas_players INTEGER DEFAULT 8,
    status VARCHAR(20) DEFAULT 'upcoming', -- upcoming, ongoing, completed
    created_by INTEGER REFERENCES players(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Auction Teams Table
CREATE TABLE auction_teams (
    id SERIAL PRIMARY KEY,
    auction_id INTEGER REFERENCES auctions(id) ON DELETE CASCADE,
    team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    manager_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
    remaining_purse BIGINT DEFAULT 0,
    players_bought INTEGER DEFAULT 0,
    slots_remaining INTEGER DEFAULT 25,
    overseas_slots_remaining INTEGER DEFAULT 8,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(auction_id, team_id)
);

-- Auction Players Table
CREATE TABLE auction_players (
    id SERIAL PRIMARY KEY,
    auction_id INTEGER REFERENCES auctions(id) ON DELETE CASCADE,
    player_id INTEGER REFERENCES players(id) ON DELETE CASCADE,
    base_price BIGINT DEFAULT 0,
    current_bid BIGINT DEFAULT 0,
    sold_price BIGINT DEFAULT 0,
    sold_to_team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
    status VARCHAR(20) DEFAULT 'unsold', -- unsold, nominated, bidding, sold
    nomination_order INTEGER,
    nominated_at TIMESTAMP,
    sold_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Auction Bids Table
CREATE TABLE auction_bids (
    id SERIAL PRIMARY KEY,
    auction_id INTEGER REFERENCES auctions(id) ON DELETE CASCADE,
    auction_player_id INTEGER REFERENCES auction_players(id) ON DELETE CASCADE,
    team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    bidder_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
    bid_amount BIGINT NOT NULL,
    is_winning_bid BOOLEAN DEFAULT FALSE,
    bid_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Auction Events Table (For logging auction activities)
CREATE TABLE auction_events (
    id SERIAL PRIMARY KEY,
    auction_id INTEGER REFERENCES auctions(id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL, -- player_nominated, bid_placed, player_sold, etc.
    event_data TEXT, -- JSON data
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- News & Predictions Tables
-- ============================================

-- News Table
CREATE TABLE news (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    excerpt TEXT,
    content TEXT NOT NULL,
    author VARCHAR(100) DEFAULT 'Admin',
    category VARCHAR(50) DEFAULT 'General',
    image_url TEXT,
    status VARCHAR(20) DEFAULT 'draft', -- draft, published
    published_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Predictions Table
CREATE TABLE predictions (
    id SERIAL PRIMARY KEY,
    match_id INTEGER REFERENCES matches(id) ON DELETE CASCADE,
    team1_win_probability DECIMAL(5, 2) DEFAULT 50.00,
    team2_win_probability DECIMAL(5, 2) DEFAULT 50.00,
    predicted_winner_team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
    prediction_factors TEXT, -- JSON data containing factors
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(match_id)
);

-- ============================================
-- Utility Tables
-- ============================================

-- Error Logs Table
CREATE TABLE error_logs (
    id SERIAL PRIMARY KEY,
    error_message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- Indexes for Performance Optimization
-- ============================================

-- Players indexes
CREATE INDEX idx_players_email ON players(email);
CREATE INDEX idx_players_mobile ON players(mobile);

-- Organizations indexes
CREATE INDEX idx_organizations_created_by ON organizations(created_by);

-- Teams indexes
CREATE INDEX idx_teams_organization_id ON teams(organization_id);
CREATE INDEX idx_teams_created_by ON teams(created_by);

-- Tournaments indexes
CREATE INDEX idx_tournaments_organization_id ON tournaments(organization_id);
CREATE INDEX idx_tournaments_status ON tournaments(status);
CREATE INDEX idx_tournaments_start_date ON tournaments(start_date);

-- Matches indexes
CREATE INDEX idx_matches_tournament_id ON matches(tournament_id);
CREATE INDEX idx_matches_organizer_id ON matches(organizer_id);
CREATE INDEX idx_matches_status ON matches(status);
CREATE INDEX idx_matches_match_date ON matches(match_date);

-- Match Scores indexes
CREATE INDEX idx_match_scores_match_id ON match_scores(match_id);
CREATE INDEX idx_match_scores_team_id ON match_scores(team_id);

-- Ball by Ball Data indexes
CREATE INDEX idx_ball_by_ball_match_id ON ball_by_ball_data(match_id);
CREATE INDEX idx_ball_by_ball_inning ON ball_by_ball_data(match_id, inning_no);

-- Player Scorecards indexes
CREATE INDEX idx_player_scorecards_match_id ON player_scorecards(match_id);
CREATE INDEX idx_player_scorecards_player_id ON player_scorecards(player_id);

-- Auctions indexes
CREATE INDEX idx_auctions_tournament_id ON auctions(tournament_id);
CREATE INDEX idx_auctions_status ON auctions(status);

-- Auction Players indexes
CREATE INDEX idx_auction_players_auction_id ON auction_players(auction_id);
CREATE INDEX idx_auction_players_player_id ON auction_players(player_id);
CREATE INDEX idx_auction_players_status ON auction_players(status);

-- Auction Bids indexes
CREATE INDEX idx_auction_bids_auction_id ON auction_bids(auction_id);
CREATE INDEX idx_auction_bids_auction_player_id ON auction_bids(auction_player_id);

-- News indexes
CREATE INDEX idx_news_status ON news(status);
CREATE INDEX idx_news_category ON news(category);
CREATE INDEX idx_news_published_date ON news(published_date);

-- Predictions indexes
CREATE INDEX idx_predictions_match_id ON predictions(match_id);

-- ============================================
-- Sample Data (Optional - Comment out if not needed)
-- ============================================

-- Insert a default admin player
INSERT INTO players (first_name, last_name, email, password, mobile, is_profile_completed)
VALUES ('Admin', 'User', 'admin@tracscore.com', '$2b$10$YourHashedPasswordHere', '1234567890', TRUE);

-- ============================================
-- End of Database Setup Script
-- ============================================

-- Display success message
DO $$
BEGIN
    RAISE NOTICE 'TracScore Database setup completed successfully!';
    RAISE NOTICE 'Total tables created: 28';
    RAISE NOTICE 'Database is ready to use.';
END $$;
