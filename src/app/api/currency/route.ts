const ratesUrl = 'https://api.frankfurter.dev/v1/latest?base=EUR&symbols=GBP,USD';

export async function GET() {
  try {
    const response = await fetch(ratesUrl, {next: {revalidate: 3600}});
    if (!response.ok) {
      return Response.json({error: 'Live exchange rates are temporarily unavailable.'}, {status: 503});
    }

    const data = await response.json() as {
      base?: unknown;
      date?: unknown;
      rates?: {GBP?: unknown; USD?: unknown};
    };
    const gbp = data.rates?.GBP;
    const usd = data.rates?.USD;
    if (
      data.base !== 'EUR' ||
      typeof data.date !== 'string' ||
      typeof gbp !== 'number' || !Number.isFinite(gbp) || gbp <= 0 ||
      typeof usd !== 'number' || !Number.isFinite(usd) || usd <= 0
    ) {
      return Response.json({error: 'The exchange-rate service returned invalid data.'}, {status: 503});
    }

    return Response.json(
      {base: 'EUR', date: data.date, rates: {EUR: 1, GBP: gbp, USD: usd}},
      {headers: {'Cache-Control': 'public, max-age=3600'}}
    );
  } catch (error) {
    console.error('Unable to retrieve live exchange rates.', error);
    return Response.json({error: 'Live exchange rates are temporarily unavailable.'}, {status: 503});
  }
}
