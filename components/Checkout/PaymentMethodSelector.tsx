import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  CreditCard,
  Landmark,
  LockKeyhole,
  MonitorSmartphone,
  Search,
  Smartphone,
  WalletCards,
  X,
} from "lucide-react-native";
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
      .filter((group) => group.instruments.length > 0);
  }, [search, sortedGroups]);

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
    <View className="mb-6 overflow-hidden rounded-3xl border border-black/10 bg-white p-4">
      <View className="mb-5">
        <Text className="font-editorialMedium text-xl text-black/90">
          Payment Method
        </Text>

        <Text className="mt-1 font-saansMedium text-sm text-black/55">
          Choose how you want to complete your payment.
        </Text>
      </View>

      {/* Disabled eSewa */}
      <View className="mb-4 flex-row items-center rounded-2xl bg-black/[.025] p-4 opacity-60">
        <View className="h-12 w-12 items-center justify-center rounded-xl bg-[#60BB46]/10">
          <WalletCards size={22} color="#60BB46" />
        </View>

        <View className="ml-4 flex-1">
          <Text className="font-editorialMedium text-base text-black/80">
            eSewa
          </Text>

          <Text className="mt-0.5 font-saansMedium text-xs text-black/40">
            Direct eSewa payment
          </Text>
        </View>

        <View className="flex-row items-center gap-1.5 rounded-full bg-red-600 px-3 py-1.5">
          <LockKeyhole size={12} color="#ffffff" />

          <Text className="font-saansSemiBold text-[10px] uppercase text-white">
            Coming Soon
          </Text>
        </View>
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

          {/* Search */}
          <View className="mb-4 flex-row items-center rounded-2xl border border-black/10 bg-black/[.025] px-4">
            <Search size={19} color="rgba(0,0,0,0.4)" />

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search bank or payment method"
              placeholderTextColor="rgba(0,0,0,0.35)"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              clearButtonMode="never"
              className="h-12 flex-1 px-3 font-saansMedium text-sm text-black/80"
            />

            {search.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear payment search"
                onPress={clearSearch}
                hitSlop={10}
                className="h-8 w-8 items-center justify-center rounded-full bg-black/5"
              >
                <X size={16} color="rgba(0,0,0,0.55)" />
              </Pressable>
            ) : null}
          </View>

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
            <View className="gap-3">
              {selectedGroup?.instruments.map((instrument: Instrument) => {
                const isSelected =
                  value?.bankType === selectedGroup.bankType &&
                  value.instrument === instrument.InstrumentCode;

                return (
                  <Pressable
                    key={instrument.InstrumentCode}
                    onPress={() => {
                      onChange({
                        bankType: selectedGroup.bankType,

                        instrument: instrument.InstrumentCode,
                      });
                    }}
                    className={`flex-row items-center rounded-2xl border p-4 ${
                      isSelected
                        ? "border-light-primary bg-light-primary/10"
                        : "border-black/10 bg-black/[.015]"
                    }`}
                  >
                    <View
                      className={`h-6 w-6 items-center justify-center rounded-full border-2 ${
                        isSelected ? "border-light-primary" : "border-black/20"
                      }`}
                    >
                      {isSelected ? (
                        <View className="h-3.5 w-3.5 rounded-full bg-light-primary" />
                      ) : null}
                    </View>

                    <View className="ml-4 flex-1">
                      <Text className="font-saansSemiBold text-base text-black/75">
                        {instrument.InstrumentName ||
                          instrument.InstitutionName ||
                          instrument.InstrumentCode}
                      </Text>

                      {instrument.InstitutionName &&
                      instrument.InstitutionName !==
                        instrument.InstrumentName ? (
                        <Text className="mt-1 font-saansMedium text-xs text-black/45">
                          {instrument.InstitutionName}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </>
      )}
    </View>
  );
}
