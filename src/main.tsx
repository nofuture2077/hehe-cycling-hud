import { Component, type ReactNode, useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { type CyclingData, type GpxTrack, useCyclingCore } from './core';
import { getLayout } from './hud/registry';
import { isHudWidget } from './hud/layouts/widget';
import { useVersionCheck } from './hooks/useVersionCheck';

const { Component: CyclingHud } = getLayout('default');

// ponytail: fallback so the design still renders when opened outside a Moblin browser source
const previewData: CyclingData = {
  speedKmh: 0,
  maxSpeedKmh: 0,
  distanceKm: 0,
  splitDistanceKm: 0,
  city: 'Tokyo',
  region: 'Tokyo',
  country: 'Japan',
  countryFlag: '🇯🇵',
  temperatureC: 20,
  feelsLikeC: 18,
  windKmh: 12,
  windGustKmh: 21,
  windDirectionDeg: 240,
  humidity: 0.6,
  weatherCondition: 'clear',
  isDaylight: true,
  localTime: '09:00',
  gradientPercent: 0,
  maxGradientPercent: 0,
  elevationGainM: 0,
  elevationLossM: 0,
  splitElevationGainM: 0,
  splitElevationLossM: 0,
  altitudeM: 0,
  runCount: 0,
  onLift: false,
  heartRateBpm: 0,
  powerWatts: 0,
  sessionMaxHeartRateBpm: 0,
  sessionMaxPowerWatts: 0,
  latitude: null,
  longitude: null,
};

// shown instead of previewData when HeheChat's settings preview embeds the HUD (#...&preview=true)
const isPreview = new URLSearchParams(window.location.hash.slice(1)).get('preview') === 'true';
const demoData: CyclingData = {
  ...previewData,
  speedKmh: 27.4,
  maxSpeedKmh: 48.1,
  distanceKm: 42.3,
  splitDistanceKm: 12.1,
  gradientPercent: 4.2,
  maxGradientPercent: 9.8,
  elevationGainM: 610,
  elevationLossM: 540,
  splitElevationGainM: 180,
  splitElevationLossM: 150,
  altitudeM: 2937,
  runCount: 7,
  heartRateBpm: 142,
  powerWatts: 215,
  sessionMaxHeartRateBpm: 171,
  sessionMaxPowerWatts: 480,
};

// the preview's track while none is picked, so the track map and the elevation profile show too: a winding road
// that climbs and drops again, as GPX like a picked track
const DEMO_TRACK: GpxTrack = {
  id: 'demo',
  filename: 'demo.gpx',
  content: `<gpx><trk><trkseg>${Array.from({ length: 120 }, (_, i) => {
    const t = (i / 119) * 1.6 * Math.PI;
    const lat = 47.26 + 0.03 * Math.sin(t) + 0.006 * Math.sin(5 * t);
    const lon = 11.39 + 0.05 * Math.cos(t) + 0.004 * Math.cos(7 * t);
    const ele = 600 + 250 * Math.sin(t * 1.25) + 40 * Math.sin(6 * t);
    return `<trkpt lat="${lat.toFixed(5)}" lon="${lon.toFixed(5)}"><ele>${ele.toFixed(1)}</ele></trkpt>`;
  }).join('')}</trkseg></trk></gpx>`,
};

// the preview goes through the weather icons, one every few seconds, so the streamer sees each of them
const DEMO_WEATHER: [string, boolean][] = [
  ['clear', true],
  ['partlyCloudy', true],
  ['cloudy', true],
  ['drizzle', true],
  ['rain', true],
  ['heavyRain', true],
  ['thunderstorms', true],
  ['snow', true],
  ['foggy', true],
  ['windy', true],
  ['clear', false],
];

function useDemoWeather(on: boolean) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % DEMO_WEATHER.length), 4000);
    return () => clearInterval(timer);
  }, [on]);

  const [weatherCondition, isDaylight] = DEMO_WEATHER[index];
  return { weatherCondition, isDaylight };
}

// the preview rides the slope too, so the streamer sees the altimeter scroll and the run number turn into a lift
// ticket: down the run the altitude drops with the speed (a slope of about 17°, 0 to 3 m a second), where the speed
// comes to a stop a fast chairlift takes the rider back up (LIFT_MS m a second), then the next run, its number one more
const SLOPE = 0.3;
const LIFT_MS = 5;

// The preview's speed, one step a second: it builds up 1 to 2 km/h a step to a cruising speed, wanders there a little
// slower and a little faster, brakes down to 0, stands for a moment and builds up again
type DemoSpeed = { speed: number; phase: 'build' | 'cruise' | 'brake' | 'stop'; left: number; target: number };
const between = (min: number, max: number) => min + Math.random() * (max - min);
function nextSpeed({ speed, phase, left, target }: DemoSpeed): DemoSpeed {
  if (phase === 'build') {
    const next = Math.min(target, speed + between(1, 2));
    return next >= target ? { speed: next, phase: 'cruise', left: Math.round(between(10, 18)), target } : { speed: next, phase, left, target };
  }
  if (phase === 'cruise') {
    const next = Math.max(target - 4, Math.min(target + 4, speed + between(-1.5, 1.5)));
    return left > 1 ? { speed: next, phase, left: left - 1, target } : { speed: next, phase: 'brake', left: 0, target };
  }
  if (phase === 'brake') {
    const next = Math.max(0, speed - between(3, 6));
    return next > 0 ? { speed: next, phase, left, target } : { speed: 0, phase: 'stop', left: 3, target };
  }
  return left > 1 ? { speed: 0, phase, left: left - 1, target } : { speed: 0, phase: 'build', left: 0, target: Math.round(between(28, 40)) };
}

type DemoRide = { speed: DemoSpeed; altitudeM: number; elevationLossM: number; runCount: number; onLift: boolean };

function nextRide(ride: DemoRide): DemoRide {
  const { altitudeM, elevationLossM, runCount, onLift } = ride;
  if (onLift) {
    const top = demoData.altitudeM;
    return altitudeM + LIFT_MS >= top
      ? { ...ride, altitudeM: top, onLift: false, runCount: runCount + 1, speed: { speed: 0, phase: 'build', left: 0, target: Math.round(between(28, 40)) } }
      : { ...ride, altitudeM: altitudeM + LIFT_MS };
  }
  const speed = nextSpeed(ride.speed);
  if (speed.phase === 'stop') return { ...ride, speed: { ...speed, speed: 0 }, onLift: true };
  const drop = (speed.speed / 3.6) * SLOPE;
  return { ...ride, speed, altitudeM: altitudeM - drop, elevationLossM: elevationLossM + drop };
}

function useDemoRide(on: boolean) {
  const [ride, setRide] = useState<DemoRide>({
    speed: { speed: 0, phase: 'build', left: 0, target: 34 },
    altitudeM: demoData.altitudeM,
    elevationLossM: demoData.elevationLossM,
    runCount: demoData.runCount,
    onLift: false,
  });

  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => setRide(nextRide), 1000);
    return () => clearInterval(timer);
  }, [on]);

  return {
    onLift: ride.onLift,
    runCount: ride.runCount,
    altitudeM: Math.round(ride.altitudeM * 10) / 10,
    speedKmh: Math.round(ride.speed.speed * 10) / 10,
    elevationLossM: Math.round(ride.elevationLossM),
  };
}

interface BannerProps {
  background: string;
  color: string;
  children: ReactNode;
}

function Banner({ background, color, children }: BannerProps) {
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        padding: '10px 16px',
        background,
        color,
        fontFamily: 'sans-serif',
        fontSize: 14,
        zIndex: 9999,
      }}
    >
      {children}
    </div>
  );
}

// a bad telemetry field must never take the whole overlay down with it
class HudErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return <Banner background="#c62828" color="#fff">HUD-Renderfehler: {this.state.error.message}</Banner>;
    }
    return this.props.children;
  }
}

function DebugPanel({ status, debug }: { status: string; debug: ReturnType<typeof useCyclingCore>['debug'] }) {
  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        padding: '8px 12px',
        background: 'rgba(0,0,0,0.75)',
        color: '#0f0',
        fontFamily: 'monospace',
        fontSize: 12,
        lineHeight: 1.5,
        zIndex: 9999,
        whiteSpace: 'pre',
      }}
    >
      {`status: ${status}
telemetry messages: ${debug.telemetryCount}
chat messages: ${debug.chatCount}
last chat user: ${debug.lastChatUser ?? '-'}
last chat text: ${debug.lastChatText ?? '-'}
last message error: ${debug.lastMessageError ?? '-'}
last chat raw: ${debug.lastChatRaw ?? '-'}
last telemetry raw: ${debug.lastTelemetryRaw ?? '-'}`}
    </div>
  );
}

// HeheChat's unified overlay source shows one cluster per frame (#...&widget=gauges&slot=bottom-right&settings={...})
// with the settings of its block, and moves a frame or changes its settings by changing its hash, which doesn't
// reload the page
const hashParam = (name: string) => new URLSearchParams(window.location.hash.slice(1)).get(name);
const widgetParam = hashParam('widget');
const widget = isHudWidget(widgetParam) ? widgetParam : undefined;

function readSettings(): Record<string, unknown> {
  try {
    const settings = JSON.parse(hashParam('settings') ?? '{}');
    return settings && typeof settings === 'object' && !Array.isArray(settings) ? settings : {};
  } catch {
    return {};
  }
}

function useHashParam<T>(read: () => T) {
  const [value, setValue] = useState(read);

  useEffect(() => {
    const update = () => setValue(read);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  return value;
}

const readSlot = () => hashParam('slot') ?? undefined;
// the standalone HUD reads its settings from the profile
const readWidgetSettings = () => (widget ? readSettings() : null);

function CyclingRoot() {
  const settings = useHashParam(readWidgetSettings);
  const { data, config, configLoaded, pause, status, error, debug, debugVisible, gpxTrack, logo } = useCyclingCore(settings);
  const slot = useHashParam(readSlot);
  const demoWeather = useDemoWeather(isPreview && !data);
  const demoRide = useDemoRide(isPreview && !data);

  // Long-lived browser-source sessions must pick up a new build without a manual OBS reload.
  useVersionCheck({
    checkInterval: 30 * 60 * 1000,
    remoteManifestUrl: window.location.origin + '/manifest.json',
    onNewVersionDetected: (_current, latest) => {
      if (latest) localStorage.setItem('hehe-cycling-hud-current-version', latest);
      window.location.reload();
    },
  });

  return (
    <>
      {status === 'error' && (
        <Banner background="#c62828" color="#fff">Moblin-Verbindung fehlgeschlagen: {error}</Banner>
      )}
      {configLoaded && (
        <CyclingHud
          data={data ?? (isPreview ? { ...demoData, ...demoWeather, ...demoRide } : previewData)}
          config={config}
          pause={pause}
          gpxTrack={gpxTrack ?? (isPreview ? DEMO_TRACK : null)}
          logo={logo}
          widget={widget}
          slot={slot}
        />
      )}
      {debugVisible && <DebugPanel status={status} debug={debug} />}
    </>
  );
}

// wraps the whole overlay, not just the HUD - a throw anywhere here must never blank the page
ReactDOM.createRoot(document.getElementById('cycling')!).render(
  <HudErrorBoundary>
    <CyclingRoot />
  </HudErrorBoundary>
);
