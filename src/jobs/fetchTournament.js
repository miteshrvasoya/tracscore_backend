"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
var axios_1 = require("axios");
var db_1 = require("../models/db");
var date_fns_1 = require("date-fns");
var API_KEY = "e09b1921-5c1f-4d1b-bfdc-3958efae1e55";
var BASE_URL = "https://api.cricapi.com/v1";
function fetchAndStoreSeries(organizationId) {
    return __awaiter(this, void 0, void 0, function () {
        var response, _i, _a, series, insertQuery, dbobj, year, end_date, parsedDate, formattedDate, tournamentId, error_1;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    console.log("📡 Fetching Series & Match Info from CricAPI...");
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, 8, , 9]);
                    return [4 /*yield*/, axios_1.default.get("".concat(BASE_URL, "/series?apikey=").concat(API_KEY, "&offset=0"))];
                case 2:
                    response = _b.sent();
                    console.log("Response: ", response);
                    if (response.data.status !== "success") {
                        console.error("Failed to fetch series data.");
                        return [2 /*return*/];
                    }
                    _i = 0, _a = response.data.data;
                    _b.label = 3;
                case 3:
                    if (!(_i < _a.length)) return [3 /*break*/, 7];
                    series = _a[_i];
                    console.log("Series: ", series);
                    insertQuery = "\n                INSERT INTO tournaments (title, start_date, end_date, total_teams, total_matches, organization_id)\n                VALUES ($1, $2, $3, $4, $5, $6)\n                RETURNING id;\n            ";
                    dbobj = new db_1.db();
                    year = series.startDate.split("-")[0];
                    end_date = year + " " + series.endDate;
                    parsedDate = (0, date_fns_1.parse)(end_date, 'yyyy MMM dd', new Date());
                    formattedDate = (0, date_fns_1.format)(parsedDate, 'yyyy-MM-dd');
                    return [4 /*yield*/, dbobj.executeQuery(insertQuery, [
                            series.name,
                            series.startDate,
                            formattedDate,
                            series.squads,
                            series.matches || 0,
                            organizationId
                        ])];
                case 4:
                    tournamentId = _b.sent();
                    console.log("Inserted Series: ".concat(series.name, " with ID: ").concat(tournamentId));
                    return [4 /*yield*/, fetchAndStoreMatches(series.id, tournamentId)];
                case 5:
                    _b.sent();
                    _b.label = 6;
                case 6:
                    _i++;
                    return [3 /*break*/, 3];
                case 7: return [3 /*break*/, 9];
                case 8:
                    error_1 = _b.sent();
                    console.error("Error fetching series:", error_1);
                    return [3 /*break*/, 9];
                case 9: return [2 /*return*/];
            }
        });
    });
}
function fetchAndStoreMatches(seriesId, tournamentId) {
    return __awaiter(this, void 0, void 0, function () {
        var response, _i, _a, match, error_2;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    _b.trys.push([0, 6, , 7]);
                    return [4 /*yield*/, axios_1.default.get("".concat(BASE_URL, "/series_info?apikey=").concat(API_KEY, "&id=").concat(seriesId))];
                case 1:
                    response = _b.sent();
                    if (response.data.status !== "success") {
                        console.error("Failed to fetch matches for series:", seriesId);
                        return [2 /*return*/];
                    }
                    _i = 0, _a = response.data.data.matchList;
                    _b.label = 2;
                case 2:
                    if (!(_i < _a.length)) return [3 /*break*/, 5];
                    match = _a[_i];
                    return [4 /*yield*/, fetchAndStoreMatchInfo(match.id, tournamentId)];
                case 3:
                    _b.sent();
                    _b.label = 4;
                case 4:
                    _i++;
                    return [3 /*break*/, 2];
                case 5: return [3 /*break*/, 7];
                case 6:
                    error_2 = _b.sent();
                    console.error("Error fetching matches:", error_2.message);
                    return [3 /*break*/, 7];
                case 7: return [2 /*return*/];
            }
        });
    });
}
function fetchAndStoreMatchInfo(matchId, tournamentId) {
    return __awaiter(this, void 0, void 0, function () {
        var response, organizer_id, matchData, dbobj, teamIds, _i, _a, teamName, teamId, toss_winner_id, match_winner_id, insertMatchQuery, matchInsertResult, dbMatchId, error_3;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    _b.trys.push([0, 12, , 13]);
                    return [4 /*yield*/, axios_1.default.get("".concat(BASE_URL, "/match_info?apikey=").concat(API_KEY, "&id=").concat(matchId))];
                case 1:
                    response = _b.sent();
                    if (response.data.status !== "success") {
                        console.error("Failed to fetch match info:", matchId);
                        return [2 /*return*/];
                    }
                    organizer_id = 1;
                    matchData = response.data.data;
                    console.log("Match Data: ", matchData);
                    dbobj = new db_1.db();
                    teamIds = [];
                    _i = 0, _a = matchData.teams;
                    _b.label = 2;
                case 2:
                    if (!(_i < _a.length)) return [3 /*break*/, 5];
                    teamName = _a[_i];
                    return [4 /*yield*/, getOrInsertTeam(teamName, dbobj)];
                case 3:
                    teamId = _b.sent();
                    console.log("---- Team Id: ", teamId);
                    teamIds.push(teamId);
                    _b.label = 4;
                case 4:
                    _i++;
                    return [3 /*break*/, 2];
                case 5:
                    toss_winner_id = null;
                    if (!matchData.matchStarted) return [3 /*break*/, 7];
                    return [4 /*yield*/, getOrInsertTeam(matchData.tossWinner, dbobj)];
                case 6:
                    // Fetch Toss Winner Team ID
                    toss_winner_id = _b.sent();
                    console.log("Toss Winner Team Id: ", toss_winner_id);
                    _b.label = 7;
                case 7:
                    match_winner_id = null;
                    if (!matchData.matchEnded) return [3 /*break*/, 9];
                    return [4 /*yield*/, getOrInsertTeam(matchData.matchWinner, dbobj)];
                case 8:
                    // Fetch Match Winner Team ID
                    match_winner_id = _b.sent();
                    console.log("Match Winner Team Id: ", match_winner_id);
                    _b.label = 9;
                case 9:
                    insertMatchQuery = "\n      INSERT INTO matches (organizer_id, tournament_id, external_match_id, match_date, venue, format, status, toss_winner_team_id, match_winner_team_id, team_ids)\n      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)\n      RETURNING id;\n    ";
                    return [4 /*yield*/, dbobj.executeQuery(insertMatchQuery, [
                            organizer_id,
                            tournamentId,
                            matchData.id,
                            matchData.date,
                            matchData.venue,
                            matchData.matchType,
                            matchData.status,
                            toss_winner_id,
                            match_winner_id,
                            JSON.stringify(teamIds),
                        ])];
                case 10:
                    matchInsertResult = _b.sent();
                    console.log("matchInsertResult : ", matchInsertResult);
                    dbMatchId = matchInsertResult;
                    console.log("Inserted Match: ".concat(matchData.name, " with ID: ").concat(dbMatchId));
                    // Store match scores
                    return [4 /*yield*/, fetchAndStoreMatchScores(matchData, dbMatchId, dbobj)];
                case 11:
                    // Store match scores
                    _b.sent();
                    return [3 /*break*/, 13];
                case 12:
                    error_3 = _b.sent();
                    console.error("Error fetching match info:", error_3);
                    return [3 /*break*/, 13];
                case 13: return [2 /*return*/];
            }
        });
    });
}
function fetchAndStoreMatchScores(matchData, dbMatchId, dbobj) {
    return __awaiter(this, void 0, void 0, function () {
        var _i, _a, score, teamName, teamId, insertScoreQuery, scoreResult, error_4;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    console.log("fetchAndStoreMatchScores", matchData);
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, 7, , 8]);
                    if (!matchData.score)
                        return [2 /*return*/];
                    _i = 0, _a = matchData.score;
                    _b.label = 2;
                case 2:
                    if (!(_i < _a.length)) return [3 /*break*/, 6];
                    score = _a[_i];
                    teamName = score.inning.split(" Inning")[0];
                    return [4 /*yield*/, getOrInsertTeam(teamName, dbobj)];
                case 3:
                    teamId = _b.sent();
                    insertScoreQuery = "\n        INSERT INTO match_scores (match_id, team_id, inning_no, runs, wickets, overs)\n        VALUES ($1, $2, $3, $4, $5, $6);\n      ";
                    return [4 /*yield*/, dbobj.executeQuery(insertScoreQuery, [
                            dbMatchId,
                            teamId,
                            score.inning.includes("1") ? 1 : 2,
                            score.r,
                            score.w,
                            score.o
                        ])];
                case 4:
                    scoreResult = _b.sent();
                    console.log("scoreResult: ", scoreResult);
                    console.log("Inserted Score for ".concat(teamName, " (").concat(score.inning, "): ").concat(score.r, " runs"));
                    _b.label = 5;
                case 5:
                    _i++;
                    return [3 /*break*/, 2];
                case 6: return [3 /*break*/, 8];
                case 7:
                    error_4 = _b.sent();
                    console.error("Error fetching match scores:", error_4);
                    return [3 /*break*/, 8];
                case 8: return [2 /*return*/];
            }
        });
    });
}
/**
 * Fetch team ID if exists, otherwise insert and return new ID
 */
function getOrInsertTeam(teamName, dbobj) {
    return __awaiter(this, void 0, void 0, function () {
        var findTeamQuery, teamResult, insertTeamQuery, insertResult;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    findTeamQuery = "SELECT id FROM teams WHERE full_name = $1 AND organization_id = 1 LIMIT 1;";
                    return [4 /*yield*/, dbobj.executeQuery(findTeamQuery, [teamName])];
                case 1:
                    teamResult = _a.sent();
                    console.log("Team Result:", teamResult);
                    if (!(teamResult.length > 0 && teamResult[0].id)) return [3 /*break*/, 2];
                    return [2 /*return*/, teamResult[0].id]; // Return existing team_id
                case 2:
                    insertTeamQuery = "INSERT INTO teams (short_name, full_name, organization_id) VALUES ($1, $2, 1) RETURNING id;";
                    return [4 /*yield*/, dbobj.executeQuery(insertTeamQuery, [teamName, teamName])];
                case 3:
                    insertResult = _a.sent();
                    console.log("Inserted Team:", insertResult);
                    return [2 /*return*/, insertResult]; // Return new team_id
            }
        });
    });
}
fetchAndStoreSeries(1);
