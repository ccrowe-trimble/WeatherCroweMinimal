import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

// Define standard arbitrary shapes for the weather payload structure
// Expand these types as you understand the exact structure of your JSON documents
export interface WeatherData {
    [key: string]: any;
}

interface WeatherStore {
    liveData: WeatherData;
    minuteData: WeatherData;
    updateLiveData: (newData: WeatherData) => void;
    updateMinuteData: (newData: WeatherData) => void;
}

export const useWeatherStore = create<WeatherStore>()(
    immer((set) => ({
        liveData: {},
        minuteData: {},

        // Shallow merge root properties. If you need deep merges for nested objects,
        // you can use libraries like lodash.merge or write a recursive merge,
        // but typically a top-level property overwrite is sufficient for standard telemetry updates.
        updateLiveData: (newData) =>
            set((state) => {
                state.liveData = { ...state.liveData, ...newData };
            }),

        updateMinuteData: (newData) =>
            set((state) => {
                state.minuteData = { ...state.minuteData, ...newData };
            }),
    }))
);
