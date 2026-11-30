Build-time snapshots of EDGAR's ticker indexes, taken 2026-11-30.
`tickers.ts` fetches the live files first and falls back to these when EDGAR
is slow, throttled or unreachable, so search still works on a cold start.
Refresh: download company_tickers_exchange.json and company_tickers_mf.json
from https://www.sec.gov/files/ (send a User-Agent with a contact address) and
keep only the `cik` and `symbol` columns of the fund file.
