import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useDeviceStore = create(
  persist(
    (set) => ({
      devices: [],
      selectedDevice: null,
      setDevices: (devices) => set({ devices }),
      updateDevice: (deviceId, updates) =>
        set((state) => ({
          devices: state.devices.map((d) =>
            d.deviceId === deviceId ? { ...d, ...updates } : d
          ),
        })),
      updateSensorData: (deviceId, sensorData) =>
        set((state) => ({
          devices: state.devices.map((d) =>
            d.deviceId === deviceId
              ? {
                  ...d,
                  sensors: d.sensors.map((s) =>
                    s.groupId === sensorData.groupId && s.sensorId === sensorData.sensorId
                      ? sensorData
                      : s
                  ),
                }
              : d
          ),
        })),
      selectDevice: (deviceId) => set({ selectedDevice: deviceId }),
    }),
    {
      name: 'device-storage',
      partialize: (state) => ({ selectedDevice: state.selectedDevice }),
    }
  )
);
