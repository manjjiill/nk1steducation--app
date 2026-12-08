import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import Toast from "react-native-toast-message";

import { ESEWA_INSTRUMENT_CODE, getEsewaConfig } from "./esewa";

/**
 * The flat eSewa discount on a checkout, as the backend applies it
 * (applyEsewaDiscount): taken off when paying with eSewa and the total is
 * more than the discount. A preview; the backend prices the order.
 *
 * Shows a toast when choosing eSewa turns the discount on.
 */
export function useEsewaDiscount(
  selection: { instrument: string } | null | undefined,
  total: number,
) {
  const { data: esewaConfig } = useQuery({
    queryKey: ["esewa-config"],
    queryFn: getEsewaConfig,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const offered = esewaConfig?.enabled ? esewaConfig.discountAmount : 0;
  const isEsewa = selection?.instrument === ESEWA_INSTRUMENT_CODE;
  const esewaDiscount = isEsewa && offered > 0 && total > offered ? offered : 0;

  const wasApplied = useRef(false);

  useEffect(() => {
    const isApplied = esewaDiscount > 0;

    if (isApplied && !wasApplied.current) {
      Toast.show({
        type: "success",
        text1: `Rs. ${esewaDiscount} eSewa discount applied`,
        text2: "Your total has been reduced.",
      });
    }

    wasApplied.current = isApplied;
  }, [esewaDiscount]);

  return {
    esewaDiscount,
    finalTotal: Math.max(0, total - esewaDiscount),
  };
}
