import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Keyboard,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  Check,
  CreditCard,
  Landmark,
  MonitorSmartphone,
  Search,
  Smartphone,
  WalletCards,
  X,
} from "lucide-react-native";
import { useQuery } from "@tanstack/react-query";
import RemoteImage from "@/components/ui/RemoteImage";
import {
  ESEWA_INSTRUMENT_CODE,
  ESEWA_WEB_INSTRUMENT_CODE,
  getEsewaConfig,
  isEsewaInstrument,
} from "@/lib/payment/esewa";
import type {
  GroupedInstrument,
  Instrument,
} from "@/lib/api/purchase/purchase.type";

export type PaymentSelection = {
  bankType: string;
  instrument: string;
};

type Props = {
  value: PaymentSelection | null;

  groups: GroupedInstrument[];

  isLoading?: boolean;
  isError?: boolean;

  onChange: (value: PaymentSelection | null) => void;

  onRetry?: () => void;
};

const bankTypeLabels: Record<string, string> = {
  CheckoutGateway: "Wallets",
  MBanking: "Mobile Banking",
  EBanking: "Internet Banking",
  checkoutcard: "Card Payment",
};

const bankTypeOrder = [
  "CheckoutGateway",
  "MBanking",
  "EBanking",
  "checkoutcard",
];

function normalize(value?: string) {
  return (value ?? "").toLowerCase().trim();
}

function getBankTypeOrder(bankType: string) {
  const position = bankTypeOrder.indexOf(bankType);

  return position === -1 ? bankTypeOrder.length : position;
}

function instrumentMatchesSearch(
  instrument: Instrument,
  bankType: string,
  search: string,
) {
  const normalizedSearch = normalize(search);

  if (!normalizedSearch) {
    return true;
  }

  const searchableValues = [
    instrument.InstrumentName,
    instrument.InstitutionName,
    instrument.InstrumentCode,
    instrument.BankType,
    bankType,
    bankTypeLabels[bankType],
  ];

  return searchableValues.some((value) =>
    normalize(value).includes(normalizedSearch),
  );
}

function CategoryIcon({
  bankType,
  selected,
}: {
  bankType: string;
  selected: boolean;
}) {
  const color = selected ? "#ffffff" : "#6251D9";

  if (bankType === "CheckoutGateway") {
    return <WalletCards size={19} color={color} />;
  }

  if (bankType === "MBanking") {
    return <Smartphone size={19} color={color} />;
  }

  if (bankType === "EBanking") {
    return <MonitorSmartphone size={19} color={color} />;
  }

  if (bankType === "checkoutcard") {
    return <CreditCard size={19} color={color} />;
  }

  return <Landmark size={19} color={color} />;
}

const WALLET_BANK_TYPE = "CheckoutGateway";

/** Used until the backend reports its configured eSewa discount. */
const DEFAULT_ESEWA_DISCOUNT = 100;

function esewaMatchesSearch(search: string) {
  const query = normalize(search);

  return !query || "esewa wallet".includes(query) || query.includes("esewa");
}

function getInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (!words.length) return "?";

  return words.length === 1
    ? words[0].slice(0, 2).toUpperCase()
    : (words[0][0] + words[1][0]).toUpperCase();
}

/** The bank or wallet logo NPS sends, or its initials when there is none. */
function InstrumentLogo({ instrument }: { instrument: Instrument }) {
  const [failed, setFailed] = useState(false);

  const name =
    instrument.InstitutionName ||
    instrument.InstrumentName ||
    instrument.InstrumentCode;

  return (
    <View className="h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-black/[.06] bg-white">
      {instrument.LogoUrl && !failed ? (
        <RemoteImage
          source={{ uri: instrument.LogoUrl }}
          resizeMode="contain"
          style={{ width: 36, height: 36 }}
          accessibilityLabel={name}
          onError={() => setFailed(true)}
        />
      ) : (
        <Text className="font-saansBold text-sm text-light-primary">
          {getInitials(name)}
        </Text>
      )}
    </View>
  );
}

function SelectedMark({ selected }: { selected: boolean }) {
  return selected ? (
    <View className="h-6 w-6 items-center justify-center rounded-full bg-light-primary">
      <Check size={14} color="#ffffff" strokeWidth={3} />
    </View>
  ) : (
    <View className="h-6 w-6 rounded-full border-2 border-black/15" />
  );
}

function EsewaOption({
  selected,
  payOnWebsite,
  offerText,
  onPress,
  onTogglePayOnWebsite,
}: {
  selected: boolean;
  /** Pay on eSewa's website inside the app instead of the eSewa app. */
  payOnWebsite: boolean;
  offerText: string | null;
  onPress: () => void;
  onTogglePayOnWebsite: () => void;
}) {
  return (
    <View>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel="Pay with eSewa"
        onPress={onPress}
        className={`flex-row items-center rounded-2xl border p-3.5 ${
          selected
            ? "border-[#60BB46] bg-[#60BB46]/[.08]"
            : "border-[#60BB46]/30 bg-[#60BB46]/[.04] active:bg-[#60BB46]/[.08]"
        }`}
      >
        {/* Same white tile as the bank logos, logo centred inside it. */}
        <View className="h-12 w-12 items-center justify-center rounded-xl border border-black/[.06] bg-white">
          <Image
            source={require("@/assets/images/esewa.webp")}
            style={{ width: 30, height: 30, borderRadius: 7 }}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        </View>

        <View className="ml-3.5 flex-1">
          <Text className="font-saansSemiBold text-[15px] text-black/85">
            eSewa
          </Text>

          {offerText ? (
            <Text className="mt-0.5 font-saansMedium text-xs text-[#2f8f1f]">
              {offerText}
            </Text>
          ) : null}
        </View>

        {selected ? (
          <View className="h-6 w-6 items-center justify-center rounded-full bg-[#60BB46]">
            <Check size={14} color="#ffffff" strokeWidth={3} />
          </View>
        ) : (
          <View className="h-6 w-6 rounded-full border-2 border-black/15" />
        )}
      </Pressable>

      {/*
       * The app cannot tell whether the eSewa app is installed, so students
       * without it can choose eSewa's website, which opens inside the app.
       */}
      {selected ? (
        <Pressable
          accessibilityRole="button"
          onPress={onTogglePayOnWebsite}
          hitSlop={6}
          className="mt-2 flex-row items-center px-1"
        >
          <Text className="font-saansMedium text-xs text-black/55">
            {payOnWebsite
              ? "Paying on the eSewa website. "
              : "No eSewa app? "}
          </Text>
          <Text className="font-saansSemiBold text-xs text-[#2f8f1f] underline">
            {payOnWebsite ? "Use the eSewa app instead" : "Pay on the eSewa website"}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function PaymentMethodSelector({
  value,
  groups,
  isLoading = false,
  isError = false,
  onChange,
  onRetry,
}: Props) {
  const [activeBankType, setActiveBankType] = useState("");

  const [search, setSearch] = useState("");

  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const searchInputRef = useRef<TextInput>(null);

  /*
   * Closing the keyboard (back button, swipe) should also leave the search
   * field, so it does not stay highlighted.
   */
  useEffect(() => {
    const subscription = Keyboard.addListener("keyboardDidHide", () => {
      searchInputRef.current?.blur();
    });

    return () => subscription.remove();
  }, []);

  const { data: esewaConfig } = useQuery({
    queryKey: ["esewa-config"],
    queryFn: getEsewaConfig,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  /*
   * Shown unless the backend says eSewa is off (neither the app flow nor the
   * web checkout). While the config loads it is shown, as before.
   */
  const isEsewaAvailable =
    !esewaConfig ||
    (esewaConfig.enabled &&
      (esewaConfig.flows.INTENT || esewaConfig.flows.EPAY));

  const esewaDiscount =
    esewaConfig && esewaConfig.discountAmount > 0
      ? esewaConfig.discountAmount
      : DEFAULT_ESEWA_DISCOUNT;

  const esewaOfferText = esewaDiscount
    ? `Get Rs. ${esewaDiscount} off when you pay with eSewa`
    : null;

  const sortedGroups = useMemo(() => {
    return groups
      .filter((group) => group.instruments.length > 0)
      .sort(
        (first, second) =>
          getBankTypeOrder(first.bankType) - getBankTypeOrder(second.bankType),
      );
  }, [groups]);

  /*
   * Search all groups and remove categories
   * which do not contain matching instruments.
   */
  const filteredGroups = useMemo(() => {
    return sortedGroups
      .map((group) => ({
        ...group,

        instruments: group.instruments.filter((instrument) =>
          instrumentMatchesSearch(instrument, group.bankType, search),
        ),
      }))
      .filter(
        (group) =>
          group.instruments.length > 0 ||
          (group.bankType === WALLET_BANK_TYPE &&
            isEsewaAvailable &&
            esewaMatchesSearch(search)),
      );
  }, [isEsewaAvailable, search, sortedGroups]);

  /*
   * Select the first available category when:
   *
   * - instruments initially load
   * - search removes the current category
   */
  useEffect(() => {
    if (!filteredGroups.length) {
      setActiveBankType("");
      return;
    }

    const activeGroupStillExists = filteredGroups.some(
      (group) => group.bankType === activeBankType,
    );

    if (!activeGroupStillExists) {
      setActiveBankType(filteredGroups[0].bankType);
    }
  }, [activeBankType, filteredGroups]);

  /*
   * Clear a selected instrument when the
   * backend no longer returns it.
   *
   * Searching does not clear the selection.
   */
  useEffect(() => {
    if (!value) {
      return;
    }

    if (isEsewaInstrument(value.instrument)) {
      return;
    }

    const selectionStillExists = sortedGroups.some((group) =>
      group.instruments.some(
        (instrument) =>
          group.bankType === value.bankType &&
          instrument.InstrumentCode === value.instrument,
      ),
    );

    if (!selectionStillExists) {
      onChange(null);
    }
  }, [onChange, sortedGroups, value]);

  const selectedGroup = filteredGroups.find(
    (group) => group.bankType === activeBankType,
  );

  const clearSearch = () => {
    setSearch("");
  };

  return (
    <Pressable
      accessible={false}
      onPress={Keyboard.dismiss}
      className="mb-6 overflow-hidden rounded-3xl border border-black/10 bg-white p-4"
    >
      <View className="mb-5">
        <Text className="font-editorialMedium text-xl text-black/90">
          Payment Method
        </Text>

        <Text className="mt-1 font-saansMedium text-sm text-black/55">
          Choose how you want to complete your payment.
        </Text>
      </View>

      {isLoading ? (
        <View className="items-center justify-center py-12">
          <ActivityIndicator size="small" color="#6251D9" />

          <Text className="mt-3 font-saansMedium text-sm text-black/50">
            Loading payment methods...
          </Text>
        </View>
      ) : isError ? (
        <View className="items-center py-10">
          <Text className="text-center font-saansMedium text-sm text-red-600">
            Failed to load payment methods.
          </Text>

          {onRetry ? (
            <Pressable
              onPress={onRetry}
              className="mt-4 rounded-full border border-light-primary px-5 py-2"
            >
              <Text className="font-saansSemiBold text-sm text-light-primary">
                Try Again
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : sortedGroups.length === 0 ? (
        <View className="items-center py-10">
          <Text className="text-center font-saansMedium text-sm text-black/50">
            No payment methods are currently available.
          </Text>
        </View>
      ) : (
        <>
          {/* Search */}
          <View
            className={`mb-4 h-12 flex-row items-center rounded-full border bg-white px-4 ${
              isSearchFocused ? "border-light-primary" : "border-black/[.08]"
            }`}
            style={{
              shadowColor: "#5749da",
              shadowOpacity: isSearchFocused ? 0.18 : 0.06,
              shadowRadius: isSearchFocused ? 12 : 8,
              shadowOffset: { width: 0, height: 4 },
              elevation: isSearchFocused ? 4 : 1,
            }}
          >
            <Search
              size={18}
              color={isSearchFocused ? "#5749da" : "rgba(0,0,0,0.35)"}
            />

            <TextInput
              ref={searchInputRef}
              value={search}
              onChangeText={setSearch}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              placeholder="Search banks and wallets"
              placeholderTextColor="rgba(0,0,0,0.35)"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              clearButtonMode="never"
              className="h-12 flex-1 px-3 font-saansMedium text-[15px] text-black/85"
            />

            {search.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear payment search"
                onPress={clearSearch}
                hitSlop={10}
                className="h-7 w-7 items-center justify-center rounded-full bg-black/[.06]"
              >
                <X size={14} color="rgba(0,0,0,0.6)" />
              </Pressable>
            ) : null}
          </View>

          {/* Category tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              gap: 10,
              paddingBottom: 16,
            }}
          >
            {filteredGroups.map((group) => {
              const isActive = group.bankType === activeBankType;

              const categorySelected = value?.bankType === group.bankType;

              return (
                <Pressable
                  key={group.bankType}
                  onPress={() => {
                    Keyboard.dismiss();
                    setActiveBankType(group.bankType);
                  }}
                  className={`flex-row items-center gap-2 rounded-full px-4 py-2.5 ${
                    isActive
                      ? "bg-light-primary"
                      : categorySelected
                        ? "bg-light-primary/15"
                        : "bg-black/[.04]"
                  }`}
                >
                  <CategoryIcon bankType={group.bankType} selected={isActive} />

                  <Text
                    className={`font-saansSemiBold text-xs ${
                      isActive ? "text-white" : "text-black/65"
                    }`}
                  >
                    {bankTypeLabels[group.bankType] || group.bankType}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {filteredGroups.length === 0 ? (
            <View className="items-center py-10">
              <Search size={25} color="rgba(0,0,0,0.25)" />

              <Text className="mt-3 text-center font-saansMedium text-sm text-black/50">
                No payment methods found for “{search.trim()}”.
              </Text>

              <Pressable
                onPress={clearSearch}
                className="mt-4 rounded-full border border-light-primary px-5 py-2"
              >
                <Text className="font-saansSemiBold text-sm text-light-primary">
                  Clear Search
                </Text>
              </Pressable>
            </View>
          ) : (
            <View className="gap-2.5">
              {selectedGroup?.bankType === WALLET_BANK_TYPE &&
              isEsewaAvailable &&
              esewaMatchesSearch(search) ? (
                <EsewaOption
                  selected={
                    value?.bankType === WALLET_BANK_TYPE &&
                    isEsewaInstrument(value.instrument)
                  }
                  payOnWebsite={value?.instrument === ESEWA_WEB_INSTRUMENT_CODE}
                  offerText={esewaOfferText}
                  onPress={() => {
                    Keyboard.dismiss();
                    // Keep the student's app/website choice when re-tapped.
                    if (isEsewaInstrument(value?.instrument)) return;
                    onChange({
                      bankType: WALLET_BANK_TYPE,
                      instrument: ESEWA_INSTRUMENT_CODE,
                    });
                  }}
                  onTogglePayOnWebsite={() =>
                    onChange({
                      bankType: WALLET_BANK_TYPE,
                      instrument:
                        value?.instrument === ESEWA_WEB_INSTRUMENT_CODE
                          ? ESEWA_INSTRUMENT_CODE
                          : ESEWA_WEB_INSTRUMENT_CODE,
                    })
                  }
                />
              ) : null}

              {selectedGroup?.instruments.map((instrument: Instrument) => {
                const isSelected =
                  value?.bankType === selectedGroup.bankType &&
                  value.instrument === instrument.InstrumentCode;

                const name =
                  instrument.InstrumentName ||
                  instrument.InstitutionName ||
                  instrument.InstrumentCode;

                const subtitle =
                  instrument.InstitutionName &&
                  instrument.InstitutionName !== instrument.InstrumentName
                    ? instrument.InstitutionName
                    : null;

                return (
                  <Pressable
                    key={instrument.InstrumentCode}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    onPress={() => {
                      Keyboard.dismiss();
                      onChange({
                        bankType: selectedGroup.bankType,
                        instrument: instrument.InstrumentCode,
                      });
                    }}
                    className={`flex-row items-center rounded-2xl border p-3.5 ${
                      isSelected
                        ? "border-light-primary bg-light-primary/[.06]"
                        : "border-black/[.07] bg-white active:bg-black/[.02]"
                    }`}
                  >
                    <InstrumentLogo instrument={instrument} />

                    <View className="ml-3.5 flex-1">
                      <Text
                        numberOfLines={1}
                        className="font-saansSemiBold text-[15px] text-black/85"
                      >
                        {name}
                      </Text>

                      {subtitle ? (
                        <Text
                          numberOfLines={1}
                          className="mt-0.5 font-saansMedium text-xs text-black/45"
                        >
                          {subtitle}
                        </Text>
                      ) : null}
                    </View>

                    <SelectedMark selected={isSelected} />
                  </Pressable>
                );
              })}
            </View>
          )}
        </>
      )}
    </Pressable>
  );
}
