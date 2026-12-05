"""
International location definitions, country metadata, and major tech hub coordinates.
Defaults to India (IN) as the primary country.
"""

COUNTRIES = [
    {
        "code": "IN",
        "name": "India",
        "center": [20.5937, 78.9629],
        "zoom": 5,
        "currency": "INR",
        "cities": [
            {"name": "Bengaluru", "latitude": 12.9716, "longitude": 77.5946, "state": "Karnataka"},
            {"name": "Mumbai", "latitude": 19.0760, "longitude": 72.8777, "state": "Maharashtra"},
            {"name": "Delhi / NCR", "latitude": 28.6139, "longitude": 77.2090, "state": "Delhi"},
            {"name": "Hyderabad", "latitude": 17.3850, "longitude": 78.4867, "state": "Telangana"},
            {"name": "Pune", "latitude": 18.5204, "longitude": 73.8567, "state": "Maharashtra"},
            {"name": "Chennai", "latitude": 13.0827, "longitude": 80.2707, "state": "Tamil Nadu"},
            {"name": "Noida", "latitude": 28.5355, "longitude": 77.3910, "state": "Uttar Pradesh"},
            {"name": "Gurugram", "latitude": 28.4595, "longitude": 77.0266, "state": "Haryana"},
            {"name": "Kolkata", "latitude": 22.5726, "longitude": 88.3639, "state": "West Bengal"},
            {"name": "Ahmedabad", "latitude": 23.0225, "longitude": 72.5714, "state": "Gujarat"},
        ],
    },
    {
        "code": "US",
        "name": "United States",
        "center": [37.0902, -95.7129],
        "zoom": 4,
        "currency": "USD",
        "cities": [
            {"name": "San Francisco", "latitude": 37.7749, "longitude": -122.4194, "state": "CA"},
            {"name": "New York", "latitude": 40.7128, "longitude": -74.0060, "state": "NY"},
            {"name": "Seattle", "latitude": 47.6062, "longitude": -122.3321, "state": "WA"},
            {"name": "Austin", "latitude": 30.2672, "longitude": -97.7431, "state": "TX"},
            {"name": "Boston", "latitude": 42.3601, "longitude": -71.0589, "state": "MA"},
            {"name": "Chicago", "latitude": 41.8781, "longitude": -87.6298, "state": "IL"},
            {"name": "Los Angeles", "latitude": 34.0522, "longitude": -118.2437, "state": "CA"},
        ],
    },
    {
        "code": "GB",
        "name": "United Kingdom",
        "center": [55.3781, -3.4360],
        "zoom": 6,
        "currency": "GBP",
        "cities": [
            {"name": "London", "latitude": 51.5074, "longitude": -0.1278, "state": "England"},
            {"name": "Manchester", "latitude": 53.4808, "longitude": -2.2426, "state": "England"},
            {"name": "Edinburgh", "latitude": 55.9533, "longitude": -3.1883, "state": "Scotland"},
            {"name": "Birmingham", "latitude": 52.4862, "longitude": -1.8904, "state": "England"},
            {"name": "Cambridge", "latitude": 52.2053, "longitude": 0.1218, "state": "England"},
            {"name": "Oxford", "latitude": 51.7520, "longitude": -1.2577, "state": "England"},
        ],
    },
    {
        "code": "DE",
        "name": "Germany",
        "center": [51.1657, 10.4515],
        "zoom": 6,
        "currency": "EUR",
        "cities": [
            {"name": "Berlin", "latitude": 52.5200, "longitude": 13.4050, "state": "Berlin"},
            {"name": "Munich", "latitude": 48.1351, "longitude": 11.5820, "state": "Bavaria"},
            {"name": "Frankfurt", "latitude": 50.1109, "longitude": 8.6821, "state": "Hesse"},
            {"name": "Hamburg", "latitude": 53.5511, "longitude": 9.9937, "state": "Hamburg"},
            {"name": "Cologne", "latitude": 50.9375, "longitude": 6.9603, "state": "North Rhine-Westphalia"},
        ],
    },
    {
        "code": "CA",
        "name": "Canada",
        "center": [56.1304, -106.3468],
        "zoom": 4,
        "currency": "CAD",
        "cities": [
            {"name": "Toronto", "latitude": 43.6532, "longitude": -79.3832, "state": "Ontario"},
            {"name": "Vancouver", "latitude": 49.2827, "longitude": -123.1207, "state": "British Columbia"},
            {"name": "Montreal", "latitude": 45.5017, "longitude": -73.5673, "state": "Quebec"},
            {"name": "Ottawa", "latitude": 45.4215, "longitude": -75.6972, "state": "Ontario"},
            {"name": "Calgary", "latitude": 51.0447, "longitude": -114.0719, "state": "Alberta"},
        ],
    },
    {
        "code": "AU",
        "name": "Australia",
        "center": [-25.2744, 133.7751],
        "zoom": 4,
        "currency": "AUD",
        "cities": [
            {"name": "Sydney", "latitude": -33.8688, "longitude": 151.2093, "state": "NSW"},
            {"name": "Melbourne", "latitude": -37.8136, "longitude": 144.9631, "state": "VIC"},
            {"name": "Brisbane", "latitude": -27.4698, "longitude": 153.0251, "state": "QLD"},
            {"name": "Perth", "latitude": -31.9505, "longitude": 115.8605, "state": "WA"},
        ],
    },
    {
        "code": "FR",
        "name": "France",
        "center": [46.2276, 2.2137],
        "zoom": 6,
        "currency": "EUR",
        "cities": [
            {"name": "Paris", "latitude": 48.8566, "longitude": 2.3522, "state": "Île-de-France"},
            {"name": "Lyon", "latitude": 45.7640, "longitude": 4.8357, "state": "Auvergne-Rhône-Alpes"},
            {"name": "Bordeaux", "latitude": 44.8378, "longitude": -0.5792, "state": "Nouvelle-Aquitaine"},
            {"name": "Toulouse", "latitude": 43.6047, "longitude": 1.4442, "state": "Occitanie"},
            {"name": "Marseille", "latitude": 43.2965, "longitude": 5.3698, "state": "Provence-Alpes-Côte d'Azur"},
            {"name": "Nantes", "latitude": 47.2184, "longitude": -1.5536, "state": "Pays de la Loire"},
        ],
    },
    {
        "code": "NL",
        "name": "Netherlands",
        "center": [52.1326, 5.2913],
        "zoom": 7,
        "currency": "EUR",
        "cities": [
            {"name": "Amsterdam", "latitude": 52.3676, "longitude": 4.9041, "state": "North Holland"},
            {"name": "Rotterdam", "latitude": 51.9244, "longitude": 4.4777, "state": "South Holland"},
            {"name": "Utrecht", "latitude": 52.0907, "longitude": 5.1214, "state": "Utrecht"},
            {"name": "Eindhoven", "latitude": 51.4416, "longitude": 5.4697, "state": "North Brabant"},
        ],
    },
    {
        "code": "IE",
        "name": "Ireland",
        "center": [53.1424, -7.6921],
        "zoom": 7,
        "currency": "EUR",
        "cities": [
            {"name": "Dublin", "latitude": 53.3498, "longitude": -6.2603, "state": "Leinster"},
            {"name": "Cork", "latitude": 51.8985, "longitude": -8.4756, "state": "Munster"},
            {"name": "Galway", "latitude": 53.2707, "longitude": -9.0568, "state": "Connacht"},
        ],
    },
    {
        "code": "SG",
        "name": "Singapore",
        "center": [1.3521, 103.8198],
        "zoom": 11,
        "currency": "SGD",
        "cities": [
            {"name": "Singapore", "latitude": 1.3521, "longitude": 103.8198, "state": "Central"},
        ],
    },
]

DEFAULT_COUNTRY = "IN"

def get_country(country_code: str) -> dict:
    """Return country configuration or a sensible fallback."""
    code = (country_code or DEFAULT_COUNTRY).upper().strip()
    for c in COUNTRIES:
        if c["code"] == code:
            return c
    # Fallback for dynamic/custom countries
    return {
        "code": code,
        "name": code,
        "center": [20.0, 0.0],
        "zoom": 4,
        "currency": "USD",
        "cities": [],
    }

def get_city_coords(country_code: str, city_name: str) -> tuple[float | None, float | None]:
    """Retrieve latitude & longitude for a recognized city."""
    if not city_name:
        return None, None
    country = get_country(country_code)
    city_lower = city_name.strip().lower()
    for city in country.get("cities", []):
        if city["name"].lower() in city_lower or city_lower in city["name"].lower():
            return city["latitude"], city["longitude"]
    return None, None
