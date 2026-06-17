"use client";

import { useState, useEffect, memo } from "react";
import { motion } from "framer-motion";
import { Cloud, Sun, CloudRain, Snowflake, Wind } from "@phosphor-icons/react";

interface WeatherData {
  temp: number;
  code: number;
  isDay: boolean;
}

function getWeatherIcon(code: number) {
  if (code <= 1) return Sun;
  if (code <= 3) return Cloud;
  if (code <= 48) return Cloud;
  if (code <= 67) return CloudRain;
  if (code <= 77) return Snowflake;
  if (code <= 86) return Snowflake;
  return Wind;
}

function getWeatherLabel(code: number): string {
  if (code === 0) return "晴朗";
  if (code === 1) return "大部晴朗";
  if (code === 2) return "多云";
  if (code === 3) return "阴";
  if (code <= 48) return "雾";
  if (code <= 55) return "毛毛雨";
  if (code <= 57) return "冻雨";
  if (code <= 65) return "雨";
  if (code <= 67) return "冻雨";
  if (code <= 77) return "雪";
  if (code <= 82) return "阵雨";
  if (code <= 86) return "阵雪";
  return "大风";
}

async function fetchWeather(lat: number, lon: number): Promise<WeatherData | null> {
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current_weather=true&timezone=auto`
    );
    const data = await res.json();
    if (data.current_weather) {
      return {
        temp: Math.round(data.current_weather.temperature),
        code: data.current_weather.weathercode,
        isDay: data.current_weather.is_day === 1,
      };
    }
  } catch { /* ignore */ }
  return null;
}

async function getCityName(lat: number, lon: number): Promise<string> {
  // Try multiple geocoding services
  const services = [
    async () => {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&format=json&accept-language=zh&zoom=10`);
      const data = await res.json();
      return data.address?.city || data.address?.town || data.address?.county || data.address?.state || "";
    },
    async () => {
      const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&localityLanguage=zh`);
      const data = await res.json();
      return data.city || data.locality || data.principalSubdivision || "";
    },
  ];

  for (const svc of services) {
    try {
      const name = await svc();
      if (name) return name;
    } catch { /* try next */ }
  }

  // Fallback: show rough coordinates
  return `${lat.toFixed(1)}°, ${lon.toFixed(1)}°`;
}

function ClockWeatherInner() {
  const [time, setTime] = useState(new Date());
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [city, setCity] = useState("定位中...");

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      let lat = 31.23;
      let lon = 121.47;
      let cityName = "上海";

      // Step 1: Try IP-based geolocation (most reliable, no permission needed)
      try {
        const ipRes = await fetch("https://ipapi.co/json/");
        const ipData = await ipRes.json();
        if (!cancelled && ipData.latitude && ipData.longitude) {
          lat = ipData.latitude;
          lon = ipData.longitude;
          cityName = ipData.city || ipData.region || cityName;
          setCity(cityName);
        }
      } catch { /* fall through */ }

      // Step 2: Try browser GPS for more precision
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000, maximumAge: 300000 });
        });
        if (!cancelled) {
          lat = pos.coords.latitude;
          lon = pos.coords.longitude;
        }
      } catch { /* use IP-based coordinates */ }

      // Step 3: Fetch weather with best coordinates
      const w = await fetchWeather(lat, lon);
      if (!cancelled && w) setWeather(w);

      // Step 4: Get precise city name if GPS was used (overwrite IP-based city)
      if (!cancelled) {
        const preciseCity = await getCityName(lat, lon);
        if (preciseCity && !preciseCity.includes("°")) {
          setCity(preciseCity);
        } else if (city === "定位中...") {
          setCity(cityName);
        }
      }
    })();

    return () => { cancelled = true; };
  }, []);

  const hours = time.getHours().toString().padStart(2, "0");
  const minutes = time.getMinutes().toString().padStart(2, "0");
  const seconds = time.getSeconds().toString().padStart(2, "0");
  const dateStr = time.toLocaleDateString("zh-CN", {
    year: "numeric", month: "long", day: "numeric", weekday: "long",
  });

  const WeatherIcon = weather ? getWeatherIcon(weather.code) : Cloud;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1, type: "spring", stiffness: 200, damping: 20 }}
      className="relative overflow-hidden rounded-[2.5rem] bg-surface border border-border/50 p-8
        shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]"
    >
      <motion.div
        animate={{ scale: [1, 1.08, 1], rotate: [0, 2, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-accent-soft/30 blur-3xl"
      />

      <div className="relative z-10">
        <div className="flex items-baseline gap-1">
          <span className="text-[4.5rem] md:text-[5.5rem] font-bold leading-none tracking-tighter text-foreground tabular-nums">
            {hours}
          </span>
          <motion.span
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
            className="text-[4.5rem] md:text-[5.5rem] font-bold leading-none tracking-tighter text-accent tabular-nums"
          >
            :
          </motion.span>
          <span className="text-[4.5rem] md:text-[5.5rem] font-bold leading-none tracking-tighter text-foreground tabular-nums">
            {minutes}
          </span>
          <span className="text-[2rem] md:text-[2.5rem] font-light text-muted/40 tabular-nums ml-1 self-end mb-1.5">
            {seconds}
          </span>
        </div>

        <p className="text-[13px] text-muted mt-2 font-medium tracking-wide">{dateStr}</p>

        {weather && (
          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="flex items-center gap-3 mt-5"
          >
            <WeatherIcon size={28} weight="duotone" className="text-accent" />
            <div>
              <span className="text-[24px] font-bold text-foreground">{weather.temp}°C</span>
              <span className="text-[12px] text-muted ml-2">{getWeatherLabel(weather.code)}</span>
            </div>
            <span className="text-[11px] text-muted/60 ml-auto">{city}</span>
          </motion.div>
        )}

        {!weather && (
          <div className="flex items-center gap-2 mt-5 text-muted/40 text-[12px]">
            <Cloud size={18} weight="duotone" />
            获取天气中...
          </div>
        )}
      </div>
    </motion.div>
  );
}

export const ClockWeather = memo(ClockWeatherInner);