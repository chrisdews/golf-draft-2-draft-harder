from __future__ import annotations

from typing import Any

MOCK_USERS: list[dict[str, str]] = [
    {
        "id": "user-chris",
        "displayName": "Chris Dews",
        "email": "chris@example.com",
        "avatarInitials": "CD",
    },
    {
        "id": "user-alice",
        "displayName": "Alice Fairway",
        "email": "alice@example.com",
        "avatarInitials": "AF",
    },
    {
        "id": "user-bob",
        "displayName": "Bob Bunker",
        "email": "bob@example.com",
        "avatarInitials": "BB",
    },
    {
        "id": "user-sam",
        "displayName": "Sam Birdie",
        "email": "sam@example.com",
        "avatarInitials": "SB",
    },
]

MOCK_TOURS: list[dict[str, Any]] = [
    {
        "tour_id": "2",
        "season_id": 2027,
        "tour_name": "US PGA Tour",
        "active": True,
    },
    {
        "tour_id": "1",
        "season_id": 2027,
        "tour_name": "DP World Tour",
        "active": True,
    },
    {
        "tour_id": "3",
        "season_id": 2027,
        "tour_name": "Asian Tour",
        "active": False,
    },
]

MOCK_FIXTURES: dict[str, list[dict[str, Any]]] = {
    "2": [
        {
            "id": "219",
            "tour_id": "2",
            "name": "The Masters Tournament",
            "course": "Augusta National Golf Club",
            "country": "USA",
            "start_date": "2027-04-08 00:00:00",
            "end_date": "2099-04-11 00:00:00",
            "type": "Stroke Play",
            "timezone": "America/New_York",
            "prize_fund": "20000000",
            "fund_currency": "USD",
        },
        {
            "id": "220",
            "tour_id": "2",
            "name": "U.S. Open",
            "course": "Pebble Beach Golf Links",
            "country": "USA",
            "start_date": "2027-06-17 00:00:00",
            "end_date": "2099-06-20 00:00:00",
            "type": "Stroke Play",
            "timezone": "America/Los_Angeles",
            "prize_fund": "21500000",
            "fund_currency": "USD",
        },
        {
            "id": "221",
            "tour_id": "2",
            "name": "The Open Championship",
            "course": "St Andrews Links (Old Course)",
            "country": "SCO",
            "start_date": "2027-07-15 00:00:00",
            "end_date": "2099-07-18 00:00:00",
            "type": "Stroke Play",
            "timezone": "Europe/London",
            "prize_fund": "17000000",
            "fund_currency": "USD",
        },
        {
            "id": "222",
            "tour_id": "2",
            "name": "Team Event (Excluded)",
            "course": "Marco Simone Golf Club",
            "country": "ITA",
            "start_date": "2027-09-24 00:00:00",
            "end_date": "2099-09-26 00:00:00",
            "type": "Team",
            "timezone": "Europe/Rome",
            "prize_fund": "0",
            "fund_currency": "USD",
        },
    ],
    "1": [
        {
            "id": "301",
            "tour_id": "1",
            "name": "BMW PGA Championship",
            "course": "Wentworth Club",
            "country": "ENG",
            "start_date": "2027-09-16 00:00:00",
            "end_date": "2099-09-19 00:00:00",
            "type": "Stroke Play",
            "timezone": "Europe/London",
            "prize_fund": "9000000",
            "fund_currency": "USD",
        },
        {
            "id": "302",
            "tour_id": "1",
            "name": "Genesis Scottish Open",
            "course": "The Renaissance Club",
            "country": "SCO",
            "start_date": "2027-07-08 00:00:00",
            "end_date": "2099-07-11 00:00:00",
            "type": "Stroke Play",
            "timezone": "Europe/London",
            "prize_fund": "9000000",
            "fund_currency": "USD",
        },
    ],
}

# Clean, de-duplicated field with matching leaderboard IDs and realistic world rankings.
MOCK_PLAYERS: list[dict[str, Any]] = [
    {"player_id": 1001, "first_name": "Scottie", "last_name": "Scheffler", "country": "USA", "world_ranking": 1, "total_to_par": -11, "holes_played": 16, "strokes": 205, "current_round": 3, "status": "active"},
    {"player_id": 1002, "first_name": "Rory", "last_name": "McIlroy", "country": "NIR", "world_ranking": 2, "total_to_par": -9, "holes_played": 18, "strokes": 207, "current_round": 3, "status": "active"},
    {"player_id": 1003, "first_name": "Xander", "last_name": "Schauffele", "country": "USA", "world_ranking": 3, "total_to_par": -8, "holes_played": 15, "strokes": 208, "current_round": 3, "status": "active"},
    {"player_id": 1004, "first_name": "Jon", "last_name": "Rahm", "country": "ESP", "world_ranking": 4, "total_to_par": -7, "holes_played": 18, "strokes": 209, "current_round": 3, "status": "active"},
    {"player_id": 1005, "first_name": "Ludvig", "last_name": "Aberg", "country": "SWE", "world_ranking": 5, "total_to_par": -6, "holes_played": 14, "strokes": 210, "current_round": 3, "status": "active"},
    {"player_id": 1006, "first_name": "Collin", "last_name": "Morikawa", "country": "USA", "world_ranking": 6, "total_to_par": -5, "holes_played": 18, "strokes": 211, "current_round": 3, "status": "active"},
    {"player_id": 1007, "first_name": "Viktor", "last_name": "Hovland", "country": "NOR", "world_ranking": 7, "total_to_par": -5, "holes_played": 17, "strokes": 211, "current_round": 3, "status": "active"},
    {"player_id": 1008, "first_name": "Hideki", "last_name": "Matsuyama", "country": "JPN", "world_ranking": 8, "total_to_par": -4, "holes_played": 18, "strokes": 212, "current_round": 3, "status": "active"},
    {"player_id": 1009, "first_name": "Tommy", "last_name": "Fleetwood", "country": "ENG", "world_ranking": 9, "total_to_par": -4, "holes_played": 18, "strokes": 212, "current_round": 3, "status": "active"},
    {"player_id": 1010, "first_name": "Bryson", "last_name": "DeChambeau", "country": "USA", "world_ranking": 10, "total_to_par": -3, "holes_played": 16, "strokes": 213, "current_round": 3, "status": "active"},
    {"player_id": 1011, "first_name": "Justin", "last_name": "Rose", "country": "ENG", "world_ranking": 11, "total_to_par": -3, "holes_played": 18, "strokes": 213, "current_round": 3, "status": "active"},
    {"player_id": 1012, "first_name": "Shane", "last_name": "Lowry", "country": "IRL", "world_ranking": 12, "total_to_par": -2, "holes_played": 18, "strokes": 214, "current_round": 3, "status": "active"},
    {"player_id": 1013, "first_name": "Patrick", "last_name": "Cantlay", "country": "USA", "world_ranking": 13, "total_to_par": -2, "holes_played": 15, "strokes": 214, "current_round": 3, "status": "active"},
    {"player_id": 1014, "first_name": "Tyrrell", "last_name": "Hatton", "country": "ENG", "world_ranking": 14, "total_to_par": -1, "holes_played": 18, "strokes": 215, "current_round": 3, "status": "active"},
    {"player_id": 1015, "first_name": "Will", "last_name": "Zalatoris", "country": "USA", "world_ranking": 15, "total_to_par": -1, "holes_played": 18, "strokes": 215, "current_round": 3, "status": "active"},
    {"player_id": 1016, "first_name": "Brian", "last_name": "Harman", "country": "USA", "world_ranking": 16, "total_to_par": 0, "holes_played": 18, "strokes": 216, "current_round": 3, "status": "active"},
    {"player_id": 1017, "first_name": "Sungjae", "last_name": "Im", "country": "KOR", "world_ranking": 17, "total_to_par": 0, "holes_played": 14, "strokes": 216, "current_round": 3, "status": "active"},
    {"player_id": 1018, "first_name": "Matt", "last_name": "Fitzpatrick", "country": "ENG", "world_ranking": 18, "total_to_par": 1, "holes_played": 18, "strokes": 217, "current_round": 3, "status": "active"},
    {"player_id": 1019, "first_name": "Jordan", "last_name": "Spieth", "country": "USA", "world_ranking": 19, "total_to_par": 1, "holes_played": 18, "strokes": 217, "current_round": 3, "status": "active"},
    {"player_id": 1020, "first_name": "Min Woo", "last_name": "Lee", "country": "AUS", "world_ranking": 20, "total_to_par": 2, "holes_played": 18, "strokes": 218, "current_round": 3, "status": "active"},
    {"player_id": 1021, "first_name": "Jason", "last_name": "Day", "country": "AUS", "world_ranking": 21, "total_to_par": 2, "holes_played": 17, "strokes": 218, "current_round": 3, "status": "active"},
    {"player_id": 1022, "first_name": "Robert", "last_name": "MacIntyre", "country": "SCO", "world_ranking": 22, "total_to_par": 3, "holes_played": 18, "strokes": 219, "current_round": 3, "status": "active"},
    {"player_id": 1023, "first_name": "Corey", "last_name": "Conners", "country": "CAN", "world_ranking": 23, "total_to_par": 3, "holes_played": 18, "strokes": 219, "current_round": 3, "status": "active"},
    {"player_id": 1024, "first_name": "Russell", "last_name": "Henley", "country": "USA", "world_ranking": 24, "total_to_par": 4, "holes_played": 18, "strokes": 220, "current_round": 3, "status": "active"},
]


def get_fixture_by_id(tournament_id: str) -> dict[str, Any] | None:
    for fixtures in MOCK_FIXTURES.values():
        for fixture in fixtures:
            if str(fixture["id"]) == str(tournament_id):
                return fixture
    return None


def get_entry_list(tournament_id: str) -> dict[str, Any] | None:
    fixture = get_fixture_by_id(tournament_id)
    if not fixture:
        return None
    entry_list = [
        {
            "player_id": p["player_id"],
            "first_name": p["first_name"],
            "last_name": p["last_name"],
            "country": p["country"],
            "world_ranking": p["world_ranking"],
        }
        for p in MOCK_PLAYERS
    ]
    return {"tournament": fixture, "entry_list": entry_list}


def get_leaderboard(tournament_id: str) -> list[dict[str, Any]]:
    fixture = get_fixture_by_id(tournament_id)
    if not fixture:
        return []
    # Deterministic slight variation per tournament so switching tournaments feels distinct.
    offset = int(tournament_id) % 5
    sorted_players = sorted(
        MOCK_PLAYERS,
        key=lambda p: (p["total_to_par"] + ((p["player_id"] + offset) % 3 - 1), p["world_ranking"]),
    )
    entries: list[dict[str, Any]] = []
    last_score: int | None = None
    position = 0
    for idx, p in enumerate(sorted_players, start=1):
        score = p["total_to_par"] + ((p["player_id"] + offset) % 3 - 1)
        if score != last_score:
            position = idx
            last_score = score
        entries.append(
            {
                "position": position,
                "player_id": p["player_id"],
                "first_name": p["first_name"],
                "last_name": p["last_name"],
                "country": p["country"],
                "holes_played": p["holes_played"],
                "current_round": p["current_round"],
                "status": p["status"],
                "strokes": 216 + score,
                "total_to_par": score,
                "world_ranking": p["world_ranking"],
            }
        )
    return entries
