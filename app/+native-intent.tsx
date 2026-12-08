/*
 * Rewrites links that open the app before Expo Router matches them.
 *
 * After paying in the eSewa app, eSewa opens
 * https://api.nk1steducation.com/api/v1/purchases/esewa/app-return/<id>.
 * The app claims that path (Universal Links / App Links, see app.json), so the
 * phone opens the app directly instead of the browser. There is no screen at
 * that path; send it to the eSewa return screen, which confirms the payment
 * with the backend.
 */
const ESEWA_APP_RETURN =
  /\/api\/v1\/purchases\/esewa\/app-return\/([A-Za-z0-9_-]{5,80})/;

export function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}) {
  try {
    const match = ESEWA_APP_RETURN.exec(path);

    if (match) {
      return `/payment/esewa?MerchantTxnId=${encodeURIComponent(match[1])}`;
    }
  } catch {
    // Fall through to the original path.
  }

  return path;
}
