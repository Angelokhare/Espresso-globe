import React, { useState, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useTexture, Html } from "@react-three/drei";
import * as THREE from "three";
import { generateObject } from "ai";
import { createFireworks } from "@ai-sdk/fireworks";
import { z } from "zod";
import "./Globe.css";

// Schemas
const WeatherInfo = z.object({
  location: z.string().min(1),
  current_temp: z.number().optional(),
  condition: z.string(),
  humidity: z.number().int().min(0).max(100).optional(),
  wind_speed: z.number().nonnegative().optional(),
  sunrise: z.string().optional(),
  sunset: z.string().optional(),
  recommendations: z.array(z.string()).optional(),
});

const WeatherForecast = z.object({
  date: z.string(),
  high_temp: z.number(),
  low_temp: z.number(),
  condition: z.string(),
});

const Output = z.object({
  current_weather: WeatherInfo,
  forecast: z.array(WeatherForecast).min(1).max(7).optional(),
  clothing_suggestions: z.array(z.string()).optional(),
  activity_recommendations: z.array(z.string()).optional(),
});

// Map condition → icon
const getConditionIcon = (condition: string) => {
  switch (condition.toLowerCase()) {
    case "sunny":
      return "/icons/weather/sunny.gif";
    case "cloudy":
    case "partly cloudy":
      return "/icons/weather/cloudy.png";
    case "raining":
    case "rain":
      return "/icons/weather/rain.png";
    case "windy":
      return "/icons/weather/windy.png";
    case "snowing":
    case "snow":
      return "/icons/weather/snow.png";
    default:
      return "/icons/weather/cloud.png"; // fallback
  }
};

// Fireworks API call
async function getWeatherInfo(location: string, preferences = "") {
  const prompt = `
You are Weather Assistant AI. Given the user's location and preferences,
provide current weather including temperature, wind speed, humidity, sunrise, sunset.

Return ONLY valid JSON that matches this shape:
{
  "current_weather": {
    "location": string,
    "current_temp"?: number,
    "condition": string,
    "humidity"?: number,
    "wind_speed"?: number,
    "sunrise"?: string,
    "sunset"?: string,
    "recommendations"?: string[]
  },
  "forecast"?: [
    {"date": string, "high_temp": number, "low_temp": number, "condition": string}
  ],
  "clothing_suggestions"?: string[],
  "activity_recommendations"?: string[]
}

Location: ${location}
Preferences: ${preferences}
Date: today
`;

  const fireworksClient = createFireworks({
    apiKey: import.meta.env.VITE_FIREWORKS_API_KEY as string,
  });

  try {
    const result = await generateObject({
      model: fireworksClient(
        "accounts/sentientfoundation/models/dobby-unhinged-llama-3-3-70b-new"
      ),
      schema: Output,
      prompt,
    });
    return result.object;
  } catch (error) {
    console.error("Weather API error:", error);
    return null;
  }
}

// Convert lat/lng → 3D position
const latLngToVector3 = (lat: number, lng: number, radius: number) => {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
};

// Earth component
const Earth = ({ searchResult }: { searchResult: any }) => {
  const earthTexture = useTexture("/land_ocean_ice_cloud_2048.jpg");
  const [radius, setRadius] = useState<number>(0.8);

  useEffect(() => {
    const updateRadius = () => {
      if (window.innerWidth >= 1200) setRadius(1.2);
      else if (window.innerWidth >= 768) setRadius(1);
      else setRadius(0.8);
    };
    updateRadius();
    window.addEventListener("resize", updateRadius);
    return () => window.removeEventListener("resize", updateRadius);
  }, []);

  return (
    <group>
      <mesh>
        <sphereGeometry args={[radius, 64, 64]} />
        <meshStandardMaterial map={earthTexture} />
      </mesh>

      {searchResult && (
        <group
          position={latLngToVector3(
            searchResult.lat,
            searchResult.lng,
            radius + 0.05
          )}
        >
          <Html center occlude zIndexRange={[0, 0]}>
            <div className="marker-glow">
              <img
                src={`https://flagcdn.com/w40/${searchResult.countryCode.toLowerCase()}.png`}
                alt={searchResult.country}
              />
            </div>
          </Html>
        </group>
      )}
    </group>
  );
};

// Globe component
const Globe: React.FC = () => {
  const [camera, setCamera] = useState<THREE.Camera | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResult, setSearchResult] = useState<any>(null);
  const [weatherData, setWeatherData] = useState<any>(null);

  const animateCameraTo = (targetPos: THREE.Vector3, duration = 1000) => {
    if (!camera) return;
    const startPos = camera.position.clone();
    const startTime = performance.now();
    const animate = (time: number) => {
      const elapsed = time - startTime;
      const t = Math.min(elapsed / duration, 1);
      camera.position.lerpVectors(startPos, targetPos, t);
      camera.lookAt(targetPos);
      if (t < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  };

  // Geolocation
  useEffect(() => {
    if (!navigator.geolocation) {
      console.warn("Geolocation not supported");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(
            `https://api.opencagedata.com/geocode/v1/json?q=${latitude}+${longitude}&key=a552448decac431f870b39d4ec51880d`
          );
          const data = await response.json();
          if (data.results && data.results.length > 0) {
            const place = data.results[0];
            const { city, town, village, country, country_code } =
              place.components;
            const userLocation = {
              city: city || town || village || "Current Location",
              country,
              countryCode: country_code,
              lat: latitude,
              lng: longitude,
            };
            setSearchResult(userLocation);
            const weather = await getWeatherInfo(userLocation.city);
            setWeatherData(weather);

            if (camera) {
              const target = latLngToVector3(latitude, longitude, 0.8);
              const newPos = target.clone().normalize().multiplyScalar(4);
              animateCameraTo(newPos);
            }
          }
        } catch (err) {
          console.error("Reverse geocoding failed:", err);
        }
      },
      (err) => console.warn("Geolocation error:", err),
      { enableHighAccuracy: true }
    );
  }, [camera]);

  // Search
  const handleSearch = async () => {
    if (!searchQuery) return;
    try {
      const response = await fetch(
        `https://api.opencagedata.com/geocode/v1/json?q=${encodeURIComponent(
          searchQuery
        )}&key=a552448decac431f870b39d4ec51880d`
      );
      const data = await response.json();
      if (data.results && data.results.length > 0) {
        const place = data.results[0];
        const { lat, lng } = place.geometry;
        const { city, town, village, country, country_code } =
          place.components;
        const location = {
          city: city || town || village,
          country,
          countryCode: country_code,
          lat,
          lng,
        };
        setSearchResult(location);
        const weather = await getWeatherInfo(location.city);
        setWeatherData(weather);

        if (camera) {
          const target = latLngToVector3(lat, lng, 0.8);
          const newPos = target.clone().normalize().multiplyScalar(4);
          animateCameraTo(newPos);
        }
      } else {
        alert("Location not found");
      }
    } catch (err) {
      console.error("Search error:", err);
    }
  };

  const weatherIcons: Record<string, string> = {
    temperature: "/icons/thermometer.png",
    wind: "/icons/wind.png",
    humidity: "/icons/humidity.png",
    sunrise: "/icons/sunrise.png",
    sunset: "/icons/sunset.png",
  };

  return (
    <>
      <div className="globe-container">
        <img src="/logo.png" alt="Logo" className="fixed-logo" />

        <div className="logo-search-wrapper">
          <div className="search-bar">
            <img src="/icons/lens.png" alt="Search" className="left-image" />
            <input
              type="text"
              placeholder="Search city or country..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === "Return") {
                  handleSearch();
                }
              }}
            />
            <button onClick={handleSearch} className="search-button">
              Search
            </button>
          </div>
        </div>

        <Canvas
          camera={{ position: [0, 0, 4], fov: 50 }}
          onCreated={({ camera }) => setCamera(camera)}
        >
          <ambientLight intensity={4} />
          <directionalLight position={[5, 5, 5]} intensity={1} />
          <Earth searchResult={searchResult} />
          <OrbitControls enableZoom={false} enablePan={false} enableRotate />
        </Canvas>
      </div>

      {/* Weather Popup - Moved OUTSIDE globe-container for better mobile compatibility */}
      {weatherData?.current_weather && searchResult && (
        <div className="weather-popup">
          <img
            src="/icons/cancel.png"
            alt="Close"
            className="weather-close-btn"
            onClick={() => {
              setWeatherData(null);
              setSearchResult(null);
            }}
          />
          <h3>
            Today's Weather in{" "}
            <span style={{ color: "#fc698e" }}>
              {searchResult.city ? `${searchResult.city}, ` : ""}
              {searchResult.country}
            </span>
          </h3>
          <img
            src={getConditionIcon(weatherData.current_weather.condition)}
            alt={weatherData.current_weather.condition}
            className="weather-main-icon"
          />
          <span className="weather-label-main">
            {weatherData.current_weather.condition}
          </span>

          <div className="weather-row">
            <div className="weather-label">
              <img
                src={weatherIcons.temperature}
                alt="Temperature"
                className="weather-icon"
              />
              <span>Temperature</span>
            </div>
            <span className="weather-value">
              {weatherData.current_weather.current_temp}°C
            </span>
          </div>

          <div className="weather-row">
            <div className="weather-label">
              <img
                src={weatherIcons.wind}
                alt="Wind"
                className="weather-icon"
              />
              <span>Wind</span>
            </div>
            <span className="weather-value">
              {weatherData.current_weather.wind_speed} km/h
            </span>
          </div>

          <div className="weather-row">
            <div className="weather-label">
              <img
                src={weatherIcons.humidity}
                alt="Humidity"
                className="weather-icon"
              />
              <span>Humidity</span>
            </div>
            <span className="weather-value">
              {weatherData.current_weather.humidity}%
            </span>
          </div>

          <div className="weather-row">
            <div className="weather-label">
              <img
                src={weatherIcons.sunrise}
                alt="Sunrise"
                className="weather-icon"
              />
              <span>Sunrise</span>
            </div>
            <span className="weather-value">
              {weatherData.current_weather.sunrise}
            </span>
          </div>

          <div className="weather-row">
            <div className="weather-label">
              <img
                src={weatherIcons.sunset}
                alt="Sunset"
                className="weather-icon"
              />
              <span>Sunset</span>
            </div>
            <span className="weather-value">
              {weatherData.current_weather.sunset}
            </span>
          </div>
        </div>
      )}
    </>
  );
};

export default Globe;
