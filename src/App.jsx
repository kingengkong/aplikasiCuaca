import { useState, useEffect } from "react";
import { useLocalStorage } from "./Hooks/useLocalStorage";
import { useToggle } from "./Hooks/useToggle";
import { useWindowSize } from "./Hooks/useWindowSize";
import "./App.css"; // pastikan ada di atas

export default function App() {
  const [city, setCity] = useLocalStorage("lastCity", "Jakarta");
  const [input, setInput] = useState(city);
  const [isFahrenheit, toggleUnit] = useToggle(false);
  const { width } = useWindowSize();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!city) return;

    const controller = new AbortController();
    const signal = controller.signal;

    async function fetchWeather() {
      try {
        setLoading(true);
        setError(null);
        setData(null);

        // 1) Geocoding
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          city
        )}&count=1`;
        const geoRes = await fetch(geoUrl, { signal });
        if (!geoRes.ok) throw new Error("Gagal mengambil data geocoding");
        const geo = await geoRes.json();
        if (!geo.results || geo.results.length === 0) {
          throw new Error("Kota tidak ditemukan");
        }

        const { latitude, longitude, name, country } = geo.results[0];

        // 2) Weather
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&temperature_unit=celsius&timezone=auto`;
        const weatherRes = await fetch(weatherUrl, { signal });
        if (!weatherRes.ok) throw new Error("Gagal mengambil data cuaca");
        const weatherJson = await weatherRes.json();

        if (!weatherJson.current_weather) {
          throw new Error("Data cuaca tidak tersedia");
        }

        setData({
          city: `${name}, ${country}`,
          ...weatherJson.current_weather,
        });
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err);
        }
      } finally {
        setLoading(false);
      }
    }

    fetchWeather();
    return () => controller.abort();
  }, [city]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input || !input.trim()) return;
    setCity(input.trim());
  };

  const convertTemp = (tempC) => (isFahrenheit ? (tempC * 9) / 5 + 32 : tempC);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-400 to-cyan-300 p-6 font-sans">
      <h1 className="text-3xl font-bold mb-6 text-white drop-shadow">
        Cuaca hari ini 🗿
      </h1>

      <form onSubmit={handleSubmit} className="mb-6 flex gap-2 w-full max-w-md">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 border border-gray-300 p-2 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          placeholder="Masukkan nama kota"
        />
        <button className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg shadow">
          Cari
        </button>
      </form>

      <button
        onClick={toggleUnit}
        className="mb-6 bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded-lg shadow"
      >
        Ubah ke {isFahrenheit ? "°C" : "°F"}
      </button>

      {loading && <p className="text-white">Loading...</p>}
      {error && <p className="text-red-500">Error: {error.message}</p>}

      {data && (
        <div
          className={`weather-card flex justify-between items-center ${
            width < 640 ? "flex-col gap-6 w-full" : "w-[640px]"
          }`}
        >
          {/* kiri: suhu */}
          <div>
            <p className="text-6xl font-bold text-gray-900">
              {typeof data.temperature === "number"
                ? convertTemp(data.temperature).toFixed(1)
                : "-"}
              °
              <span className="text-2xl font-normal">
                {isFahrenheit ? "F" : "C"}
              </span>
            </p>
            <p className="text-gray-700 text-lg">
              Angin {data.windspeed ?? "-"} km/j
            </p>
          </div>

          {/* kanan: detail */}
          <div className="text-gray-800 text-sm flex flex-col gap-2">
            <p>
              <span className="font-semibold">Kota:</span> {data.city}
            </p>
            <p>
              <span className="font-semibold">Arah Angin:</span>{" "}
              {data.winddirection ?? "-"}°
            </p>
            <p>
              <span className="font-semibold">Waktu:</span> {data.time ?? "-"}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
