import type { AssetClass, HoldingResponse, PriceSource } from '@core/api-client/cairnAPI.schemas';

const INTRADAY_CLASSES: readonly AssetClass[] = ['EQUITY', 'ETF', 'CRYPTO'];
const INTRADAY_SOURCES: readonly PriceSource[] = ['YAHOO', 'COINGECKO'];

export const hasIntradayQuotes = (holding: HoldingResponse): boolean =>
  INTRADAY_CLASSES.includes(holding.assetClass) && INTRADAY_SOURCES.includes(holding.priceSource);
