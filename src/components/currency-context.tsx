'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';
import type {ReactNode} from 'react';

export type StoreCurrency = 'EUR' | 'GBP' | 'USD';

type ExchangeRates = Record<StoreCurrency, number>;
type RateStatus = 'loading' | 'ready' | 'unavailable';

type CurrencyContextValue = {
  currency: StoreCurrency;
  rateStatus: RateStatus;
  preferenceError: boolean;
  setCurrency: (currency: StoreCurrency) => void;
  formatPrice: (locale: string, baseCurrency: string, amountMinor: number) => string;
};

const storageKey = 'krabben-display-currency-v1';
const supportedCurrencies: StoreCurrency[] = ['EUR', 'GBP', 'USD'];
const CurrencyContext = createContext<CurrencyContextValue | null>(null);

function isStoreCurrency(value: string | null): value is StoreCurrency {
  return value !== null && supportedCurrencies.includes(value as StoreCurrency);
}

export function CurrencyProvider({children}: {children: ReactNode}) {
  const [currency, setSelectedCurrency] = useState<StoreCurrency>('EUR');
  const [rates, setRates] = useState<ExchangeRates | null>(null);
  const [rateStatus, setRateStatus] = useState<RateStatus>('loading');
  const [preferenceError, setPreferenceError] = useState(false);

  useEffect(() => {
    let active = true;
    let savedCurrency: string | null = null;
    let preferenceReadFailed = false;

    try {
      savedCurrency = localStorage.getItem(storageKey);
    } catch (error) {
      console.error('Unable to read the saved currency preference.', error);
      preferenceReadFailed = true;
    }

    fetch('/api/currency')
      .then(async (response) => {
        if (!response.ok) throw new Error('Exchange rates are unavailable.');
        return response.json() as Promise<{rates?: {GBP?: unknown; USD?: unknown}}>;
      })
      .then((result) => {
        const gbp = result.rates?.GBP;
        const usd = result.rates?.USD;
        if (
          typeof gbp !== 'number' || !Number.isFinite(gbp) || gbp <= 0 ||
          typeof usd !== 'number' || !Number.isFinite(usd) || usd <= 0
        ) {
          throw new Error('The exchange-rate response was invalid.');
        }
        if (!active) return;
        setRates({EUR: 1, GBP: gbp, USD: usd});
        setRateStatus('ready');
        if (isStoreCurrency(savedCurrency)) setSelectedCurrency(savedCurrency);
        if (preferenceReadFailed) setPreferenceError(true);
      })
      .catch((error: unknown) => {
        console.error('Unable to load exchange rates.', error);
        if (active) {
          setRateStatus('unavailable');
          if (preferenceReadFailed) setPreferenceError(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const setCurrency = useCallback((nextCurrency: StoreCurrency) => {
    if (!rates || !supportedCurrencies.includes(nextCurrency)) return;
    setSelectedCurrency(nextCurrency);
    try {
      localStorage.setItem(storageKey, nextCurrency);
      setPreferenceError(false);
    } catch (error) {
      console.error('Unable to save the currency preference.', error);
      setPreferenceError(true);
    }
  }, [rates]);

  const formatPrice = useCallback((
    locale: string,
    baseCurrency: string,
    amountMinor: number
  ) => {
    let amount = amountMinor / 100;
    let displayCurrency = baseCurrency;
    if (rates) {
      const baseRate = rates[baseCurrency as StoreCurrency];
      const displayRate = rates[currency];
      if (baseRate && displayRate) {
        amount = amount / baseRate * displayRate;
        displayCurrency = currency;
      }
    }
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: displayCurrency
    }).format(amount);
  }, [currency, rates]);

  const value = useMemo(() => ({
    currency,
    rateStatus,
    preferenceError,
    setCurrency,
    formatPrice
  }), [currency, rateStatus, preferenceError, setCurrency, formatPrice]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('useCurrency must be used within a CurrencyProvider.');
  return context;
}

export function CurrencySwitcher({
  labels
}: {
  labels: {
    label: string;
    loading: string;
    unavailable: string;
    note: string;
    preferenceError: string;
  };
}) {
  const {currency, rateStatus, preferenceError, setCurrency} = useCurrency();

  return (
    <div className="store-currency-switcher">
      <label>
        <span>{labels.label}</span>
        <select
          aria-label={labels.label}
          disabled={rateStatus !== 'ready'}
          value={currency}
          onChange={(event) => {
            const value = event.currentTarget.value;
            if (isStoreCurrency(value)) setCurrency(value);
          }}
        >
          <option value="EUR">EUR (€)</option>
          <option value="GBP">GBP (£)</option>
          <option value="USD">USD ($)</option>
        </select>
      </label>
      <small role={rateStatus === 'unavailable' ? 'alert' : undefined}>
        {rateStatus === 'loading'
          ? labels.loading
          : rateStatus === 'unavailable'
            ? labels.unavailable
            : labels.note}
      </small>
      {preferenceError && <small role="status">{labels.preferenceError}</small>}
    </div>
  );
}
