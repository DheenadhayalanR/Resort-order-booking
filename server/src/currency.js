export const CURRENCIES = [
  ["INR", "India · Indian rupee"],
  ["USD", "United States · US dollar"],
  ["EUR", "Eurozone · euro"],
  ["GBP", "United Kingdom · pound sterling"],
  ["AED", "United Arab Emirates · dirham"],
  ["SGD", "Singapore · Singapore dollar"],
  ["AUD", "Australia · Australian dollar"],
  ["CAD", "Canada · Canadian dollar"],
  ["JPY", "Japan · yen"],
  ["CNY", "China · yuan"],
  ["SAR", "Saudi Arabia · riyal"],
  ["CHF", "Switzerland · Swiss franc"],
  ["NZD", "New Zealand · dollar"],
  ["ZAR", "South Africa · rand"],
  ["THB", "Thailand · baht"],
  ["MYR", "Malaysia · ringgit"],
  ["IDR", "Indonesia · rupiah"],
  ["PHP", "Philippines · peso"],
  ["KRW", "South Korea · won"],
  ["BRL", "Brazil · real"],
  ["MXN", "Mexico · peso"],
  ["TRY", "Türkiye · lira"],
  ["QAR", "Qatar · riyal"],
  ["KWD", "Kuwait · dinar"],
];

const supported = new Set(CURRENCIES.map(([code]) => code));
const rateCache = new Map();

export const isSupportedCurrency = (code) => supported.has(String(code || "").toUpperCase());

export function currencyExponent(currency) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: String(currency || "INR").toUpperCase(),
  }).resolvedOptions().maximumFractionDigits;
}

export async function getInrRate(currency) {
  const code = String(currency || "INR").toUpperCase();
  if (!isSupportedCurrency(code)) throw new Error("Choose a supported branch currency");
  const today = new Date().toISOString().slice(0, 10);
  if (code === "INR") return { rate: 1, date: today, base: "INR", quote: "INR" };
  const cached = rateCache.get(code);
  if (cached && Date.now() - cached.fetchedAt < 6 * 60 * 60 * 1000) return cached.value;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`https://api.frankfurter.dev/v2/rate/inr/${code.toLowerCase()}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`Exchange rate service returned ${response.status}`);
    const result = await response.json();
    const rate = Number(result.rate);
    if (!Number.isFinite(rate) || rate <= 0 || result.base?.toUpperCase() !== "INR" || result.quote?.toUpperCase() !== code) {
      throw new Error("Exchange rate response was invalid");
    }
    const value = { rate, date: result.date, base: "INR", quote: code };
    rateCache.set(code, { value, fetchedAt: Date.now() });
    return value;
  } finally {
    clearTimeout(timer);
  }
}

export const convertInrMinor = (inrMinor, rate, exponent) =>
  Math.round((Number(inrMinor) / 100) * Number(rate) * 10 ** Number(exponent));

export const convertMinorToInr = (minor, rate, exponent) =>
  Math.round((Number(minor) / 10 ** Number(exponent) / Number(rate)) * 100);

export const convertMinorBetweenCurrencies = (minor, sourceRate, sourceExponent, targetRate, targetExponent) =>
  convertInrMinor(
    convertMinorToInr(minor, sourceRate, sourceExponent),
    targetRate,
    targetExponent,
  );
