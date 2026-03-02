import { useWeatherStore } from '../../store/useWeatherStore';
import { useHighlight } from './useHighlight';
import './WeatherDashboard.css'; // We'll create this to store the transitions

// A reusable metric component that takes a label, value, and unit.
// In a real app, you might want these to be their own disconnected components
// that select directly from the store, but here we'll demonstrate a few examples.

export const TemperatureDisplay = () => {
    const temp = useWeatherStore((state) => state.liveData.Temperature);
    const highlightProps = useHighlight(temp);

    if (temp === undefined) return null;

    return (
        <div className={`weather-metric ${highlightProps.className || ''}`} data-expires={highlightProps['data-expires']}>
            <h3>Temperature</h3>
            <p>{temp} °C</p>
        </div>
    );
};

export const WindSpeedDisplay = () => {
    const windSpeed = useWeatherStore((state) => state.liveData.WindSpeed);
    const highlightProps = useHighlight(windSpeed);

    if (windSpeed === undefined) return null;

    return (
        <div className={`weather-metric ${highlightProps.className || ''}`} data-expires={highlightProps['data-expires']}>
            <h3>Wind Speed</h3>
            <p>{windSpeed} km/h</p>
        </div>
    );
};

export const HumidityDisplay = () => {
    const humidity = useWeatherStore((state) => state.liveData.Humidity);
    const highlightProps = useHighlight(humidity);

    if (humidity === undefined) return null;

    return (
        <div className={`weather-metric ${highlightProps.className || ''}`} data-expires={highlightProps['data-expires']}>
            <h3>Humidity</h3>
            <p>{humidity} %</p>
        </div>
    );
};

export const WeatherDashboard = () => {
    return (
        <div className="weather-dashboard">
            <TemperatureDisplay />
            <WindSpeedDisplay />
            <HumidityDisplay />
        </div>
    );
};
