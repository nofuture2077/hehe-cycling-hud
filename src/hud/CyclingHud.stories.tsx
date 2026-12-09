import type { Meta, StoryObj } from '@storybook/react-vite';
import CyclingHud, { type CyclingData, type CyclingHudConfig } from './CyclingHud';
import { defaultConfig, defaultPause } from '../core/types';
import { parseGpx } from '../core/gpx/parseGpx';
import gpxContent from '../core/gpx/fixtures/road-to-japantag.gpx?raw';
import type { GpxTrack, LogoData } from '../core/types';

const gpxTrack: GpxTrack = { id: 'road-to-japantag', filename: 'road-to-japantag.gpx', content: gpxContent };
const sampleLogoSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="45" fill="#e63946"/></svg>';
const sampleLogo: LogoData = { filename: 'logo.svg', mimeType: 'image/svg+xml', content: btoa(sampleLogoSvg) };
const gpxPoints = parseGpx(gpxContent);
const gpxMidPoint = gpxPoints[Math.floor(gpxPoints.length / 2)];

const sampleData: CyclingData = {
  speedKmh: 28,
  maxSpeedKmh: 45,
  distanceKm: 42.7,
  splitDistanceKm: 12.3,
  city: 'Zugspitze',
  region: 'Bavaria',
  country: 'Germany',
  countryFlag: '🇩🇪',
  temperatureC: 18,
  feelsLikeC: 16,
  windKmh: 14,
  windGustKmh: 25,
  windDirectionDeg: 240,
  humidity: 0.62,
  weatherCondition: 'partlyCloudy',
  isDaylight: true,
  localTime: '14:32',
  gradientPercent: 6.5,
  maxGradientPercent: 9.2,
  elevationGainM: 580,
  elevationLossM: 210,
  splitElevationGainM: 140,
  splitElevationLossM: 60,
  altitudeM: 1240,
  runCount: 0,
  onLift: false,
  heartRateBpm: 145,
  powerWatts: 255,
  sessionMaxHeartRateBpm: 168,
  sessionMaxPowerWatts: 410,
  latitude: null,
  longitude: null,
};

function HudFrame({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ position: 'relative', width: 960, height: 540, background: '#14161a', overflow: 'hidden' }}>
      <div style={{ transform: 'scale(0.5)', transformOrigin: 'top left' }}>{children}</div>
    </div>
  );
}

const meta: Meta<typeof CyclingHud> = {
  title: 'Cycling HUD/CyclingHud',
  component: CyclingHud,
  decorators: [(Story: React.ComponentType) => <HudFrame><Story /></HudFrame>],
  args: {
    data: sampleData,
    config: defaultConfig,
    pause: defaultPause,
    gpxTrack,
    logo: sampleLogo,
  },
};
export default meta;

type Story = StoryObj<typeof CyclingHud>;

export const Default: Story = {
  args: {
    config: {
      "theme": "classic",
      "layout": "default",

      "visible": {
        "speed": true,
        "distance": true,
        "location": true,
        "locationCity": true,
        "locationRegion": false,
        "locationCountry": true,
        "locationFlag": true,
        "locationTemperature": true,
        "locationWeather": true,
        "locationWeatherAtmosphere": false,
        "locationFeelsLike": false,
        "locationWind": false,
        "locationHumidity": false,
        "locationLocalTime": false,
        "gradient": true,
        "elevation": false,
        "heartRate": true,
        "power": false,
        "altitude": false,
        "runs": false,
        "vertical": false,
        "split": true,
        "showMax": false,
        "showGpxMap": true,
        "showGpxElevationMap": false,
        "showGpxPosition": true,
        "showGpxElevationPosition": true,
        "showGpxRemainingDistance": true,
        "showGpxRemainingElevation": false,
        "showGpxWaypoints": true,
        "showLogo": true
      },

      "minSpeedKmh": 1,
      "minGradientPercent": 1,
      "gradientOnlyWhenMoving": true,
      "hideLingerMs": 10000,
      "maxHeartRateBpm": 190,
      "averagePowerWatts": 250,
      "goalDistanceKm": 0,
      "goalElevationM": 0,
      "gpxMapRadius": 50000,
      "trackStyle": defaultConfig.trackStyle,
      "look": null,
      "texts": defaultConfig.texts,
      "locationName": "",
      "runCount": null
    },
    data: { ...sampleData, distanceKm: 950, latitude: gpxMidPoint.lat, longitude: gpxMidPoint.lon },
  },
};

export const Japan: Story = {
  args: {
    config: { ...defaultConfig, theme: 'japan' },
  },
};

export const Cyberpunk2077: Story = {
  args: {
    config: { ...defaultConfig, theme: 'cyberpunk2077', visible: { ...defaultConfig.visible, showGpxMap: true } },
    data: { ...sampleData, latitude: gpxMidPoint.lat, longitude: gpxMidPoint.lon },
  },
};

export const CyberpunkNetrunnerLayout: Story = {
  args: {
    config: { ...defaultConfig, theme: 'cyberpunk2077', layout: 'netrunner', visible: { ...defaultConfig.visible, showGpxMap: true } },
    data: { ...sampleData, latitude: gpxMidPoint.lat, longitude: gpxMidPoint.lon },
  },
};

const vividConfig = (layout: string): CyclingHudConfig => ({
  ...defaultConfig,
  theme: 'vivid',
  layout,
  visible: {
    ...defaultConfig.visible,
    locationTemperature: true,
    showGpxElevationMap: true,
    showGpxWaypoints: true,
    showGpxRemainingDistance: true,
    showLogo: false,
  },
});
const vividData: CyclingData = { ...sampleData, latitude: gpxMidPoint.lat, longitude: gpxMidPoint.lon };

export const VividFloat: Story = {
  args: { config: vividConfig('float'), data: vividData },
};

export const VividFloatNoRemaining: Story = {
  args: {
    config: { ...vividConfig('float'), visible: { ...vividConfig('float').visible, showGpxRemainingDistance: false } },
    data: vividData,
  },
};

// no GPX track: remaining distance/elevation and the route line come from the manual goals
export const VividFloatGoalNoGpx: Story = {
  args: {
    config: {
      ...vividConfig('float'),
      visible: { ...vividConfig('float').visible, showGpxRemainingElevation: true },
      goalDistanceKm: 120,
      goalElevationM: 1500,
    },
    data: vividData,
    gpxTrack: null,
  },
};

export const VividRings: Story = {
  args: { config: vividConfig('rings'), data: vividData },
};

export const VividRingsPause: Story = {
  args: {
    config: vividConfig('rings'),
    data: vividData,
    pause: { onBreak: true, currentBreakSeconds: 95, totalBreakSeconds: 720, breakCount: 3 },
  },
};

export const VividRibbon: Story = {
  args: { config: vividConfig('ribbon'), data: vividData },
};

export const VividStripe: Story = {
  args: { config: vividConfig('stripe'), data: vividData },
};

// a snowboarder in Zermatt, on what a snowboard stream mostly shows: deep blue sky above, white snow below
const alpineData: CyclingData = {
  ...sampleData,
  speedKmh: 43,
  maxSpeedKmh: 78,
  distanceKm: 3.9,
  city: 'Zermatt',
  country: 'Switzerland',
  countryFlag: '🇨🇭',
  temperatureC: -8,
  feelsLikeC: -14,
  windKmh: 22,
  windGustKmh: 35,
  windDirectionDeg: 300,
  weatherCondition: 'snow',
  isDaylight: true,
  gradientPercent: -32,
  elevationLossM: 1240,
  altitudeM: 2937,
  runCount: 7,
  heartRateBpm: 126,
};
const alpineConfig = (theme: string): CyclingHudConfig => ({
  ...defaultConfig,
  theme,
  layout: 'alpine',
  visible: {
    ...defaultConfig.visible,
    locationTemperature: true,
    locationFeelsLike: true,
    locationWind: true,
    showMax: true,
    showLogo: false,
  },
});
const slopeBackdrop = (Story: React.ComponentType) => (
  <>
    <div style={{ position: 'absolute', width: 1920, height: 1080, background: 'linear-gradient(#123a8c, #2f6fc4 30%, #9cc6ea 48%, #eef4f8 52%, #fff)' }} />
    <Story />
  </>
);

export const AlpinePowder: Story = {
  args: { config: alpineConfig('powder'), data: alpineData, gpxTrack: null },
  decorators: [slopeBackdrop],
};

export const AlpineRisoOnLift: Story = {
  args: { config: alpineConfig('riso'), data: { ...alpineData, speedKmh: 18, gradientPercent: 45, onLift: true }, gpxTrack: null },
  decorators: [slopeBackdrop],
};

export const AlpineLiftTicket: Story = {
  args: { config: alpineConfig('liftticket'), data: alpineData, gpxTrack: null },
  decorators: [slopeBackdrop],
};

export const SplitMode: Story = {
  args: {
    config: { ...defaultConfig, visible: { ...defaultConfig.visible, split: true } },
  },
};

export const WithMax: Story = {
  args: {
    config: { ...defaultConfig, visible: { ...defaultConfig.visible, showMax: true } },
  },
};

const speedOnlyConfig: CyclingHudConfig = {
  ...defaultConfig,
  visible: { ...defaultConfig.visible, gradient: false, distance: false, elevation: false, location: false },
};

export const SpeedOnly: Story = {
  args: { config: speedOnlyConfig },
};

const gradientOnlyConfig: CyclingHudConfig = {
  ...defaultConfig,
  visible: { ...defaultConfig.visible, speed: false, distance: false, elevation: false, location: false },
};

export const GradientOnly: Story = {
  args: { config: gradientOnlyConfig },
};

export const PauseActive: Story = {
  args: {
    pause: { onBreak: true, currentBreakSeconds: 95, totalBreakSeconds: 720, breakCount: 3 },
  },
};

export const Stationary: Story = {
  args: {
    data: { ...sampleData, speedKmh: 0, gradientPercent: 0.2 },
  },
};

export const HeartRateAndPower: Story = {
  args: {
    data: { ...sampleData, heartRateBpm: 168, powerWatts: 340 },
  },
};

const heartRateOnlyConfig: CyclingHudConfig = {
  ...defaultConfig,
  visible: { ...defaultConfig.visible, speed: false, gradient: false, distance: false, elevation: false, location: false, power: false },
};

export const HeartRateOnly: Story = {
  args: { config: heartRateOnlyConfig, data: { ...sampleData, heartRateBpm: 178 } },
};

const powerOnlyConfig: CyclingHudConfig = {
  ...defaultConfig,
  visible: { ...defaultConfig.visible, speed: false, gradient: false, distance: false, elevation: false, location: false, heartRate: false },
};

export const PowerOnly: Story = {
  args: { config: powerOnlyConfig, data: { ...sampleData, powerWatts: 400 } },
};

export const NoHeartRateOrPowerData: Story = {
  args: {
    data: { ...sampleData, heartRateBpm: 0, powerWatts: 0 },
  },
};

const gpxVisibleConfig: CyclingHudConfig = {
  ...defaultConfig,
  visible: {
    ...defaultConfig.visible,
    showGpxMap: true,
    showGpxElevationMap: true,
    showGpxPosition: true,
    showGpxElevationPosition: true,
    showGpxRemainingDistance: true,
    showGpxRemainingElevation: true,
  },
};

export const WithGpxTrack: Story = {
  args: {
    config: gpxVisibleConfig,
    data: { ...sampleData, latitude: gpxMidPoint.lat, longitude: gpxMidPoint.lon },
  },
};

export const GpxTrackZoomedMap: Story = {
  args: {
    config: { ...gpxVisibleConfig, gpxMapRadius: 500 },
    data: { ...sampleData, latitude: gpxMidPoint.lat, longitude: gpxMidPoint.lon },
  },
};

export const LogoHiddenByToggle: Story = {
  args: {
    config: { ...defaultConfig, visible: { ...defaultConfig.visible, showLogo: false } },
    logo: sampleLogo,
  },
};

export const LogoMissing: Story = {
  args: {
    config: { ...defaultConfig, visible: { ...defaultConfig.visible, showLogo: true } },
    logo: null,
  },
};
