import type { ReactNode } from 'react';
import { fmt } from '../format';
import { getWidget } from '../widgets/registry';
import type { HudContext } from '../context';
import { MetricValue } from '../minimal/Metric';
import { primaryMetric, vitalMetrics } from '../minimal/metrics';
import { weatherParts } from '../weather';
import { Rolling } from '../RollingDigits';
import type { ClusterProps, LayoutWidgets } from './registry';
import styles from './stripe.module.css';

const Logo = getWidget('logo');
const TrackMap = getWidget('trackMap');
const ElevationProfile = getWidget('elevationProfile');

// what the caption's second line says: weather, local time, distance and elevation, one after the other
function details({ data, config, visibility, gpx }: HudContext): ReactNode[] {
  const { visible, texts } = config;
  const parts: ReactNode[] = [];
  if (visible.location) {
    parts.push(...weatherParts(data, visible, texts, '°'));
    if (visible.locationLocalTime && data.localTime) parts.push(data.localTime);
  }
  if (visible.distance) {
    parts.push(
      <>
        <Rolling text={fmt(visible.split ? data.splitDistanceKm : data.distanceKm, 1)} /> {texts.unitKm}
      </>,
    );
  }
  if (visibility.showElevation) {
    parts.push(
      <>
        ↑ <Rolling text={fmt(visible.split ? data.splitElevationGainM : data.elevationGainM)} /> {texts.unitM}
      </>,
    );
  }
  if (visibility.showGpxRemainingDistance) {
    parts.push(
      <>
        <Rolling text={fmt(gpx.remainingDistanceKm, 1)} /> {texts.unitKm} {texts.toGo}
      </>,
    );
  }
  if (visibility.showGpxRemainingElevation) {
    parts.push(
      <>
        <Rolling text={fmt(gpx.remainingElevationGainM)} /> {texts.unitM} {texts.toClimb}
      </>,
    );
  }
  return parts;
}

// the ride info as a news caption: two lines of plain type in a corner, the place above, the rest below, on the
// block's background if it sets one
function Caption({ ctx, className }: ClusterProps) {
  const { data, config } = ctx;
  const { visible, stripeBackground, stripeColor } = config;
  const place = visible.location
    ? [visible.locationCity && data.city, visible.locationRegion && data.region, visible.locationCountry && data.country]
        .filter(Boolean)
        .join(', ')
    : '';
  const flag = visible.location && visible.locationFlag && data.countryFlag;
  const rest = details(ctx);
  const logo = ctx.visibility.showLogo && ctx.logo;
  if (!place && !flag && rest.length === 0 && !logo) return null;

  return (
    <div className={`${styles.caption} ${className}`}>
      <Logo ctx={ctx} />
      <div
        className={styles.lines}
        style={{ background: stripeBackground || undefined, color: stripeColor || undefined }}
      >
        {(place || flag) && (
          <div className={styles.place}>
            {flag && <span className={styles.flag}>{data.countryFlag}</span>}
            {place}
          </div>
        )}
        {rest.length > 0 && (
          <div className={styles.details}>
            {rest.map((part, i) => (
              <span key={i}>
                {i > 0 && <span className={styles.sep}>{config.texts.separatorDot}</span>}
                {part}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// the live values on one thin bar, in the theme's accent unless the block sets its colors: a small label, the value
// and its unit each
function Stripe({ ctx, className }: ClusterProps) {
  const { stripeBackground, stripeColor } = ctx.config;
  const metrics = [primaryMetric(ctx), ...vitalMetrics(ctx)].filter((m) => m.visible);
  if (metrics.length === 0) return null;

  return (
    <div className={`${styles.gauges} ${className}`}>
      <div
        className={styles.stripe}
        style={{ background: stripeBackground || undefined, color: stripeColor || undefined }}
      >
        {metrics.map((m) => (
          <span key={m.id} className={`${styles.metric} ${m.fading ? styles.fading : ''}`}>
            <span className={styles.label}>{m.label}</span>
            <MetricValue m={m} />
            <span className={styles.unit}>{m.unit}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

// as little on the picture as a news channel's: the ride info as a caption top right, the values on a thin bar
// along the bottom, the track map and elevation profile above it on the right
export default function StripeLayout({ ctx }: { ctx: HudContext }) {
  const { visibility } = ctx;
  return (
    <>
      <Caption ctx={ctx} className={styles.topRight} />
      <Stripe ctx={ctx} className={styles.bottomLeft} />
      {(visibility.showGpxMap || visibility.showGpxElevationMap) && (
        <div className={styles.bottomRight}>
          <TrackMap ctx={ctx} />
          <ElevationProfile ctx={ctx} />
        </div>
      )}
    </>
  );
}

export const widgets: LayoutWidgets = {
  info: { width: 520, height: 80, Cluster: Caption },
  gauges: { width: 900, height: 56, Cluster: Stripe },
};
