import Link from 'next/link';
import {getTranslations} from 'next-intl/server';
import {loadAdminInsights, INSIGHTS_DAYS, type DailyPoint} from '@/lib/admin/insights';

type Series = {key: keyof Omit<DailyPoint, 'day'> | 'cumulative'; label: string; tone: 'ink' | 'gold' | 'teal'; values: number[]};

const WIDTH = 600;
const HEIGHT = 180;

function pathFor(values: number[], max: number): string {
  const step = values.length > 1 ? WIDTH / (values.length - 1) : WIDTH;
  return values
    .map((value, index) => `${index === 0 ? 'M' : 'L'}${(index * step).toFixed(1)},${(HEIGHT - (value / max) * HEIGHT).toFixed(1)}`)
    .join(' ');
}

function LineChart({series, days, label}: {series: Series[]; days: string[]; label: string}) {
  const max = Math.max(1, ...series.flatMap((line) => line.values));
  const ticks = [max, Math.round(max / 2), 0];
  const labelEvery = Math.ceil(days.length / 6);
  return (
    <figure className="insight-chart">
      <div className="insight-chart-plot">
        <ol className="insight-chart-scale" aria-hidden="true">
          {ticks.map((tick, index) => <li key={index}>{tick}</li>)}
        </ol>
        <svg role="img" aria-label={label} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none">
          {[0.25, 0.5, 0.75].map((ratio) => (
            <line key={ratio} className="insight-grid" x1="0" x2={WIDTH} y1={HEIGHT * ratio} y2={HEIGHT * ratio} />
          ))}
          {series.map((line, index) => {
            const d = pathFor(line.values, max);
            return (
              <g key={line.key} className={`insight-series insight-series--${line.tone}`}>
                {index === 0 && <path className="insight-area" d={`${d} L${WIDTH},${HEIGHT} L0,${HEIGHT} Z`} />}
                <path className="insight-line" d={d} vectorEffect="non-scaling-stroke" />
              </g>
            );
          })}
        </svg>
      </div>
      <ol className="insight-chart-days" aria-hidden="true">
        {days.map((day, index) => (
          <li key={day}>{index % labelEvery === 0 || index === days.length - 1 ? day.slice(5).replace('-', '/') : ''}</li>
        ))}
      </ol>
      <figcaption className="insight-legend">
        {series.map((line) => (
          <span key={line.key}>
            <i className={`insight-swatch insight-swatch--${line.tone}`} aria-hidden="true" />
            {line.label}
            <strong>{line.key === 'cumulative' ? line.values[line.values.length - 1] : line.values.reduce((sum, value) => sum + value, 0)}</strong>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

function Donut({items, label, centre}: {items: Array<{key: string; label: string; count: number}>; label: string; centre: string}) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  const radius = 15.915;
  let offset = 25;
  return (
    <figure className="insight-donut">
      <svg role="img" aria-label={label} viewBox="0 0 42 42">
        <circle className="insight-donut-track" cx="21" cy="21" r={radius} />
        {total > 0 && items.filter((item) => item.count > 0).map((item, index) => {
          const share = (item.count / total) * 100;
          const segment = (
            <circle
              key={item.key}
              className={`insight-donut-segment insight-donut-segment--${index % 6}`}
              cx="21"
              cy="21"
              r={radius}
              strokeDasharray={`${share} ${100 - share}`}
              strokeDashoffset={offset}
            />
          );
          offset -= share;
          return segment;
        })}
        <text className="insight-donut-total" x="21" y="21">{total}</text>
        <text className="insight-donut-caption" x="21" y="26.5">{centre}</text>
      </svg>
      <ul className="insight-donut-legend">
        {items.filter((item) => item.count > 0).map((item, index) => (
          <li key={item.key}>
            <i className={`insight-swatch insight-donut-swatch--${index % 6}`} aria-hidden="true" />
            {item.label}
            <strong>{item.count}</strong>
          </li>
        ))}
        {total === 0 && <li className="insight-empty">—</li>}
      </ul>
    </figure>
  );
}

function BarList({items}: {items: Array<{key: string; label: string; count: number}>}) {
  const max = Math.max(1, ...items.map((item) => item.count));
  return (
    <ol className="admin-bars">
      {items.map((item) => (
        <li key={item.key}>
          <span>{item.label}</span>
          <span className="admin-bar"><span style={{width: `${(item.count / max) * 100}%`}} /></span>
          <strong>{item.count}</strong>
        </li>
      ))}
    </ol>
  );
}

function Delta({current, previous, label}: {current: number | null; previous: number | null; label: string}) {
  if (current === null || previous === null) return null;
  const diff = current - previous;
  const tone = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
  return (
    <span className={`insight-delta insight-delta--${tone}`} title={label}>
      {diff > 0 ? '+' : ''}{diff}
    </span>
  );
}

export function AdminInsightsLoading({label}: {label: string}) {
  return (
    <section className="admin-insights admin-insights--loading" aria-busy="true" aria-label={label}>
      <div className="insight-kpis">
        {Array.from({length: 6}, (_, index) => <div key={index} className="insight-kpi insight-skeleton" />)}
      </div>
      <div className="insight-grid-panels">
        <div className="dashboard-section insight-skeleton insight-skeleton--chart" />
        <div className="dashboard-section insight-skeleton insight-skeleton--chart" />
      </div>
    </section>
  );
}

export async function AdminInsights({locale}: {locale: string}) {
  const t = await getTranslations('Admin.insights');
  let data: Awaited<ReturnType<typeof loadAdminInsights>>;
  try {
    data = await loadAdminInsights();
  } catch (error) {
    console.error('Unable to load admin insights.', error);
    return <p className="portal-error admin-insights-error" role="alert">{t('unavailable')}</p>;
  }

  const numberFormat = new Intl.NumberFormat(locale);
  const money = new Intl.NumberFormat(locale, {style: 'currency', currency: data.orders.currency});
  const format = (value: number | null) => (value === null ? '—' : numberFormat.format(value));
  const days = data.daily.map((point) => point.day);
  const signups = data.daily.map((point) => point.signups);
  const total = data.customers.total ?? 0;
  const start = total - signups.reduce((sum, value) => sum + value, 0);
  const cumulative = signups.reduce<number[]>((list, value) => [...list, (list.at(-1) ?? start) + value], []);
  const verifiedShare = data.customers.total && data.customers.verified !== null
    ? Math.round((data.customers.verified / data.customers.total) * 100)
    : null;
  const ctr = data.traffic.views ? ((data.traffic.clicks / data.traffic.views) * 100).toFixed(1) : null;

  const kpis = [
    {label: t('customers'), value: format(data.customers.total), note: t('customersNote'), extra: null},
    {
      label: t('newCustomers', {days: INSIGHTS_DAYS}),
      value: format(data.customers.newInRange),
      note: t('vsPrevious'),
      extra: <Delta current={data.customers.newInRange} previous={data.customers.previousRange} label={t('vsPrevious')} />
    },
    {label: t('verified'), value: verifiedShare === null ? '—' : `${verifiedShare}%`, note: t('verifiedNote', {count: data.customers.verified ?? 0}), extra: null},
    {label: t('orders', {days: INSIGHTS_DAYS}), value: format(data.orders.inRange), note: money.format(data.orders.revenueMinor / 100), extra: null},
    {label: t('views'), value: format(data.traffic.views), note: t('lastDays', {days: INSIGHTS_DAYS}), extra: null},
    {label: t('clicks'), value: format(data.traffic.clicks), note: ctr === null ? t('noCtr') : t('ctr', {rate: ctr}), extra: null}
  ];

  return (
    <section className="admin-insights" aria-labelledby="admin-insights-title">
      <div className="admin-insights-heading">
        <h2 id="admin-insights-title">{t('title')}</h2>
        <Link className="community-outline-button" href={`/${locale}/admin/analytics`}>{t('fullAnalytics')}</Link>
      </div>
      <div className="insight-kpis">
        {kpis.map((kpi) => (
          <article className="insight-kpi" key={kpi.label}>
            <span>{kpi.label}</span>
            <strong>{kpi.value}{kpi.extra}</strong>
            <small>{kpi.note}</small>
          </article>
        ))}
      </div>

      <div className="insight-grid-panels">
        <section className="dashboard-section insight-panel">
          <h2>{t('customerGrowth')}</h2>
          {data.customers.newInRange === null ? <p className="shelf-message">{t('customersUnavailable')}</p> : (
            <LineChart
              days={days}
              label={t('customerGrowthLabel', {days: INSIGHTS_DAYS})}
              series={[
                {key: 'cumulative', label: t('totalAccounts'), tone: 'ink', values: cumulative},
                {key: 'signups', label: t('signupsPerDay'), tone: 'gold', values: signups}
              ]}
            />
          )}
        </section>
        <section className="dashboard-section insight-panel">
          <h2>{t('traffic')}</h2>
          <LineChart
            days={days}
            label={t('trafficLabel', {days: INSIGHTS_DAYS})}
            series={[
              {key: 'views', label: t('views'), tone: 'ink', values: data.daily.map((point) => point.views)},
              {key: 'clicks', label: t('clicks'), tone: 'gold', values: data.daily.map((point) => point.clicks)},
              {key: 'orders', label: t('ordersShort'), tone: 'teal', values: data.daily.map((point) => point.orders)}
            ]}
          />
          {data.traffic.truncated && <p className="form-hint">{t('truncated')}</p>}
        </section>
        <section className="dashboard-section insight-panel">
          <h2>{t('orderStatus')}</h2>
          <Donut
            centre={t('ordersShort')}
            label={t('orderStatusLabel', {days: INSIGHTS_DAYS})}
            items={data.orders.byStatus.map(({status, count}) => ({key: status, label: t(`status.${status}`), count}))}
          />
        </section>
        <section className="dashboard-section insight-panel">
          <h2>{t('catalogMix')}</h2>
          <BarList items={data.catalog.byFormat.map(({key, count}) => ({key, label: t.has(`format.${key}`) ? t(`format.${key}`) : key, count}))} />
          <h3>{t('catalogStatus')}</h3>
          <BarList items={data.catalog.byStatus.map(({key, count}) => ({key, label: t.has(`bookStatus.${key}`) ? t(`bookStatus.${key}`) : key, count}))} />
        </section>
      </div>
      <p className="form-hint insight-footnote">{t('footnote')}</p>
    </section>
  );
}
