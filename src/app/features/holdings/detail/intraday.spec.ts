import type { HoldingResponse } from '@core/api-client/cairnAPI.schemas';

import { hasIntradayQuotes } from './intraday';

const line = (assetClass: string, priceSource: string): HoldingResponse =>
  ({ assetClass, priceSource }) as HoldingResponse;

describe('hasIntradayQuotes', () => {
  it.each([
    ['EQUITY', 'YAHOO'],
    ['ETF', 'YAHOO'],
    ['CRYPTO', 'COINGECKO'],
  ])('should be true for a %s priced by %s', (assetClass, priceSource) => {
    expect(hasIntradayQuotes(line(assetClass, priceSource))).toBe(true);
  });

  it.each([
    ['FUND', 'AMUNDI'],
    ['FUND', 'YAHOO'],
    ['BOND', 'MANUAL'],
    ['CASH', 'MANUAL'],
  ])('should be false for a %s priced by %s', (assetClass, priceSource) => {
    expect(hasIntradayQuotes(line(assetClass, priceSource))).toBe(false);
  });

  it.each([
    ['EQUITY', 'MANUAL'],
    ['ETF', 'SG_SIRIUS'],
    ['CRYPTO', 'MANUAL'],
  ])('should be false for a %s entered by hand or fed by %s', (assetClass, priceSource) => {
    expect(hasIntradayQuotes(line(assetClass, priceSource))).toBe(false);
  });
});
