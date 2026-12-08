import React, { useEffect, useMemo, useRef, useState } from "react";
import TermsModal from "@/components/Checkout/TermsModal";
import {
  ActivityIndicator,
  BackHandler,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import RemoteImage from "@/components/ui/RemoteImage";
import { router } from "expo-router";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOutUp,
} from "react-native-reanimated";
import Toast from "react-native-toast-message";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CountingPriceTag, PriceTag, RupeeText } from "@/components/ui/Price";
import GradientBorder from "@/components/ui/GradientBorder";
import CheckoutSteps from "../BookOffer/CheckoutSteps";

import PaymentMethodSelector, {
  type PaymentSelection,
} from "./PaymentMethodSelector";
import PaymentGatewayModal from "../Payment/PaymentGatewayModal";
import DeliveryMapPicker from "../BookOffer/DeliveryMapPicker";
import { useBookShipping } from "@/lib/api/book/shipping.hook";
import { Button } from "@/components/ui/Button";
import NoResults from "@/components/ui/NoResults";

import { useAuth } from "@/lib/api/auth/auth.hook";
import { usePublicBatch } from "@/lib/api/batch/batch.hook";
import { useStoreBooks } from "@/lib/api/book/book.hook";
import {
  formatNpr,
  getBookOfferSavings,
  getPublicBookOffer,
  type BookDelivery,
} from "@/lib/api/book/book.type";
import {
  useCreatePurchase,
  usePaymentInstruments,
} from "@/lib/api/purchase/purchase.hook";
import type { PaymentFormData } from "@/lib/api/purchase/purchase.type";
import {
  isInNepal,
  lookUpPlace,
  searchPlaces,
  type LatLng,
  type SearchResult,
} from "@/lib/delivery/deliveryPlace";
import { loadSavedDelivery, saveDelivery } from "@/lib/delivery/savedDelivery";
import {
  ESEWA_WEB_INSTRUMENT_CODE,
  isEsewaInstrument,
  startEsewaPayment,
  type EsewaEpayPaymentData,
} from "@/lib/payment/esewa";
import EsewaEpayModal from "@/components/Payment/EsewaEpayModal";
import { useEsewaReturnOnForeground } from "@/lib/payment/useEsewaReturn";
import { useEsewaDiscount } from "@/lib/payment/useEsewaDiscount";
import { showErrorToast } from "@/utils/showErrorToast";
import type { BookCheckoutMode } from "@/hooks/useBatchBookOffer";

type Props = {
  /**
   * `bundle` / `book`: the batch's slug (its book offer).
   * `store`: the book's id (a book from the store).
   */
  slug: string;
  mode: BookCheckoutMode | "store";
  /** Copies to start with (from the store card). */
  initialQuantity?: number;
  bottomInset: number;
};

type DeliveryForm = Omit<BookDelivery, "location">;
type DeliveryErrors = Partial<Record<keyof BookDelivery, string>>;

const MAX_COPIES = 10;

/** Mirrors the server's checks so mistakes show before payment. */
function validateDelivery(delivery: DeliveryForm, location: LatLng | null) {
  const errors: DeliveryErrors = {};

  if (delivery.name.trim().length < 2) {
    errors.name = "Enter the receiver's name";
  }
  if (!/^\+?[0-9\s-]{7,20}$/.test(delivery.phone.trim())) {
    errors.phone = "Enter a valid phone number";
  }
  if (!location) {
    errors.location = "Pin your delivery location on the map";
  } else if (
    delivery.city.trim().length < 2 ||
    delivery.address.trim().length < 5
  ) {
    errors.address = "Still finding the address for your spot. Try again.";
  }

  return errors;
}

/**
 * Checkout for a printed book: with its batch (the bundle offer) or on its
 * own. Collects where to deliver it, then pays like a batch checkout.
 * Prices shown here are a preview; the server prices the order.
 */
export default function BookCheckoutContent({
  slug,
  mode,
  initialQuantity = 1,
  bottomInset,
}: Props) {
  const { user } = useAuth();
  const isStore = mode === "store";

  // A batch's book offer, or a book from the store.
  const {
    batch: fetchedBatch,
    isLoadingBatch,
    refetchBatch,
  } = usePublicBatch(isStore ? undefined : slug);
  const { books, isLoadingBooks, refetchBooks } = useStoreBooks(isStore);

  const batch = isStore ? null : fetchedBatch;
  const offer = getPublicBookOffer(batch?.bookOffer);
  const book = isStore
    ? books.find((storeBook) => storeBook._id === slug)
    : offer?.book;
  const isBundle = mode === "bundle";
  const isLoadingProduct = isStore
    ? isLoadingBooks && books.length === 0
    : isLoadingBatch;

  const {
    instruments,
    isLoadingInstruments,
    instrumentsError,
    refetchInstruments,
  } = usePaymentInstruments();
  const { createPurchase, isCreatingPurchase: isCreatingNpsPurchase } =
    useCreatePurchase();
  const [isStartingEsewa, setIsStartingEsewa] = useState(false);
  const isCreatingPurchase = isCreatingNpsPurchase || isStartingEsewa;

  useEsewaReturnOnForeground();

  const [paymentSelection, setPaymentSelection] =
    useState<PaymentSelection | null>(null);
  const [selectedPaymentMode, setPaymentMode] = useState<"ONLINE" | "COD">(
    "ONLINE",
  );
  const paymentMode =
    isBundle || book?.codEnabled === false ? "ONLINE" : selectedPaymentMode;
  const codRequestId = useRef(
    `mobile-cod-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
  );
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [paymentFormData, setPaymentFormData] =
    useState<PaymentFormData | null>(null);

  // eSewa's web checkout, shown in the app when its app flow is off.
  const [esewaEpay, setEsewaEpay] = useState<EsewaEpayPaymentData | null>(null);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  const [quantity, setQuantity] = useState(
    Math.min(10, Math.max(1, Math.floor(initialQuantity) || 1)),
  );
  const copies = isBundle ? 1 : quantity;

  const [delivery, setDelivery] = useState<DeliveryForm>({
    name: "",
    phone: "",
    address: "",
    city: "",
    note: "",
  });
  const [location, setLocation] = useState<LatLng | null>(null);
  const [errors, setErrors] = useState<DeliveryErrors>({});
  const [findingAddress, setFindingAddress] = useState(false);
  const lookupAbort = useRef<AbortController | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[] | null>(
    null,
  );
  const [isSearching, setIsSearching] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);
  // Delivery first, then payment (or confirming cash on delivery).
  const [step, setStep] = useState<"delivery" | "payment">("delivery");
  const scrollRef = useRef<KeyboardAwareScrollView>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const show = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hide = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const a = Keyboard.addListener(show, () => setIsKeyboardVisible(true));
    const b = Keyboard.addListener(hide, () => setIsKeyboardVisible(false));

    return () => {
      a.remove();
      b.remove();
    };
  }, []);

  /*
   * Fill empty fields from the address used last time (saved on the
   * account), else the student's name and phone. Runs once per user.
   */
  const prefilledFor = useRef<string | null>(null);
  useEffect(() => {
    if (!user || prefilledFor.current === user._id) return;
    prefilledFor.current = user._id;

    let cancelled = false;

    void loadSavedDelivery(user._id).then((local) => {
      if (cancelled) return;

      const account = user.savedDelivery;
      const accountSpot =
        account?.location && isInNepal(account.location)
          ? account.location
          : null;

      // The spot picked on this phone first, then the account's address.
      const spot = local?.location ?? accountSpot;
      const place = local
        ? { city: local.city, address: local.address }
        : accountSpot
          ? { city: account?.city ?? "", address: account?.address ?? "" }
          : null;

      // A spot the student has already picked here wins over a saved one.
      setLocation((current) => current ?? spot);

      setDelivery((current) => ({
        name: current.name || local?.name || account?.name || user.name || "",
        phone:
          current.phone || local?.phone || account?.phone || user.phone || "",
        note: current.note || local?.note || account?.note || "",
        city: current.city || place?.city || "",
        address: current.address || place?.address || "",
      }));
    });

    return () => {
      cancelled = true;
    };
  }, [user]);

  /*
   * Remember the spot as soon as it is chosen and its address is known, so
   * the next checkout does not ask for it again.
   */
  useEffect(() => {
    if (!user || !location || findingAddress || !delivery.address) return;

    void saveDelivery(user._id, {
      location,
      address: delivery.address,
      city: delivery.city,
    });
  }, [user, location, findingAddress, delivery.address, delivery.city]);

  useEffect(() => () => lookupAbort.current?.abort(), []);

  /** A spot from the map or a search: its address is looked up from it. */
  const pickSpot = (point: LatLng, known?: SearchResult["place"]) => {
    setLocation(point);
    setErrors((current) => ({
      ...current,
      location: undefined,
      address: undefined,
    }));

    lookupAbort.current?.abort();

    if (known) {
      setFindingAddress(false);
      setDelivery((current) => ({
        ...current,
        city: known.city,
        address: known.address,
      }));
      return;
    }

    const controller = new AbortController();
    lookupAbort.current = controller;
    setFindingAddress(true);
    setDelivery((current) => ({ ...current, city: "", address: "" }));

    lookUpPlace(point, controller.signal)
      .then((place) => {
        setDelivery((current) => ({
          ...current,
          city: place.city,
          address: place.address,
        }));
      })
      .catch(() => {})
      .finally(() => {
        if (lookupAbort.current === controller) setFindingAddress(false);
      });
  };

  const runSearch = async () => {
    const query = searchQuery.trim();
    if (query.length < 3 || isSearching) return;

    Keyboard.dismiss();
    setIsSearching(true);

    try {
      setSearchResults(await searchPlaces(query));
    } catch {
      setSearchResults([]);
      Toast.show({
        type: "error",
        text1: "Search failed",
        text2: "Try again.",
      });
    } finally {
      setIsSearching(false);
    }
  };

  const update = (field: keyof DeliveryForm) => (value: string) => {
    setDelivery((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  /* Pricing preview: the server works out the real amounts. */
  const batchPrice = useMemo(() => {
    const actual = batch?.actualPrice ?? 0;
    const offerPrice = batch?.offerPrice ?? 0;
    return offerPrice > 0 && offerPrice < actual ? offerPrice : actual;
  }, [batch?.actualPrice, batch?.offerPrice]);

  const bookPrice = Number(book?.price ?? 0);
  const shipping = useBookShipping(location, book?._id || "", paymentMode);
  const deliveryCharge = shipping.charge ?? 0;

  const basePrice =
    isBundle && offer ? offer.combinedPrice : bookPrice * copies;
  const savings =
    isBundle && offer && book
      ? getBookOfferSavings(batchPrice, book, offer.combinedPrice)
      : 0;
  const total = basePrice + deliveryCharge;

  // Rs. 100 (or the current offer) off when paying with eSewa.
  const { esewaDiscount, finalTotal } = useEsewaDiscount(
    paymentMode === "COD" ? null : paymentSelection,
    total,
  );

  const canContinue =
    Boolean(book) &&
    acceptedTerms &&
    (paymentMode === "COD" || Boolean(paymentSelection)) &&
    !isCreatingPurchase &&
    !findingAddress &&
    shipping.ready;

  const canGoToPayment =
    Boolean(book) && Boolean(location) && !findingAddress && shipping.ready;

  const goToPayment = () => {
    const found = validateDelivery(delivery, location);
    setErrors(found);

    if (Object.keys(found).length > 0) {
      Toast.show({
        type: "error",
        text1: "Check the delivery details",
        text2: Object.values(found)[0],
      });
      return;
    }

    Keyboard.dismiss();
    if (user && location) {
      void saveDelivery(user._id, {
        location,
        address: delivery.address.trim(),
        city: delivery.city.trim(),
        name: delivery.name.trim(),
        phone: delivery.phone.trim(),
        note: delivery.note?.trim() || undefined,
      });
    }
    setStep("payment");
    scrollRef.current?.scrollToPosition(0, 0, false);
  };

  const goBackToDelivery = () => {
    setStep("delivery");
    scrollRef.current?.scrollToPosition(0, 0, false);
  };

  // Android's back button returns to the delivery step first.
  useEffect(() => {
    if (step !== "payment") return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (!isCreatingPurchase) setStep("delivery");
        return true;
      },
    );
    return () => subscription.remove();
  }, [step, isCreatingPurchase]);

  // A book on its own grants no batch, so it returns home.
  const successPath = isBundle ? "/profile/batches" : "/(tabs)";

  const handlePayment = async () => {
    if (!book || !canContinue) return;
    if (isBundle && (!batch || !offer)) return;

    const found = validateDelivery(delivery, location);
    setErrors(found);

    if (Object.keys(found).length > 0 || !location) {
      Toast.show({
        type: "error",
        text1: "Check the delivery details",
        text2: Object.values(found)[0],
      });
      return;
    }

    if (paymentMode === "ONLINE" && !paymentSelection) return;

    Keyboard.dismiss();

    const deliveryInput: BookDelivery = {
      name: delivery.name.trim(),
      phone: delivery.phone.trim(),
      city: delivery.city.trim(),
      address: delivery.address.trim(),
      note: delivery.note?.trim() || undefined,
      paymentMode,
      ncmQuotedCharge: shipping.live
        ? (shipping.charge ?? undefined)
        : undefined,
      location: {
        lat: Number(location.lat.toFixed(6)),
        lng: Number(location.lng.toFixed(6)),
      },
    };

    const purchaseInput =
      isBundle && batch
        ? {
            productType: "BATCH" as const,
            product: batch._id,
            includeBook: true,
            delivery: deliveryInput,
          }
        : {
            productType: "BOOK" as const,
            product: book._id,
            delivery: deliveryInput,
            quantity: copies,
          };

    if (paymentMode === "COD") {
      try {
        await createPurchase({
          ...purchaseInput,
          client: "MOBILE",
          paymentMethod: "COD",
          orderRequestId: codRequestId.current,
          expectedTotal: total,
        });
        Toast.show({
          type: "success",
          text1: "COD order placed",
          text2: `Pay ${formatNpr(total)} when your book arrives.`,
        });
        router.replace(successPath as never);
      } catch (error) {
        showErrorToast(error, "Unable to place COD order");
      }
      return;
    }
    if (!paymentSelection) return;

    if (isEsewaInstrument(paymentSelection.instrument)) {
      setIsStartingEsewa(true);

      try {
        const result = await startEsewaPayment({
          ...purchaseInput,
          preferWeb: paymentSelection.instrument === ESEWA_WEB_INSTRUMENT_CODE,
        });

        if (result.kind === "epay") {
          setEsewaEpay(result.paymentData);
        } else if (result.kind === "enrolled") {
          Toast.show({ type: "success", text1: "Order placed" });
          router.replace(successPath as never);
        }
      } catch (error) {
        showErrorToast(error, "Unable to start eSewa payment");
      } finally {
        setIsStartingEsewa(false);
      }

      return;
    }

    try {
      const result = await createPurchase({
        ...purchaseInput,
        client: "MOBILE",
      });

      if (!result.paymentData) {
        Toast.show({ type: "success", text1: "Order placed" });
        router.replace(successPath as never);
        return;
      }

      setPaymentFormData({
        ...result.paymentData,
        instrumentCode: paymentSelection.instrument,
        paymentCurrency: result.paymentData.paymentCurrency ?? "NPR",
      });
    } catch (error) {
      showErrorToast(error, "Unable to start payment");
    }
  };

  if (isLoadingProduct) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator color="#5749da" />
      </View>
    );
  }

  if (!book || (!isStore && (!batch || !offer))) {
    return (
      <View className="flex-1 items-center justify-center bg-white px-6">
        <NoResults
          icon={require("../../assets/icons/3d/no-result.webp")}
          title="This book is not available"
          description={
            isStore
              ? "This book is no longer on sale or could not be loaded."
              : "The book offer for this batch has ended or could not be loaded."
          }
          actionLabel="Try again"
          onAction={() => void (isStore ? refetchBooks() : refetchBatch())}
        />
      </View>
    );
  }

  if (!book.inStock) {
    return (
      <View className="flex-1 items-center justify-center bg-white px-6">
        <NoResults
          icon={require("../../assets/icons/3d/no-result.webp")}
          title="Out of stock"
          description="This book is out of stock right now. Please check back later."
        />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white">
      <KeyboardAwareScrollView
        ref={scrollRef}
        style={{ flex: 1, backgroundColor: "#ffffff" }}
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 22,
          paddingBottom: isKeyboardVisible ? 280 : 40,
        }}
        enableOnAndroid
        enableAutomaticScroll
        extraHeight={180}
        extraScrollHeight={140}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        <View className="mb-5">
          <CheckoutSteps
            current={step === "delivery" ? 1 : 2}
            steps={[
              "Book",
              "Delivery",
              paymentMode === "COD" ? "Confirm" : "Payment",
            ]}
          />
        </View>

        {/* WHAT IS BEING BOUGHT */}
        <Animated.View
          entering={FadeInDown.duration(320)}
          className="mb-5 flex-row items-center gap-3.5 overflow-hidden rounded-3xl border border-light-primary/50 bg-light-primary/5 p-3"
        >
          {isBundle && batch ? (
            <View
              style={{ width: 88, height: 50 }}
              className="overflow-hidden rounded-xl bg-light-primary"
            >
              {batch.thumbnail ? (
                <RemoteImage
                  source={{ uri: batch.thumbnail }}
                  style={{ width: "100%", height: "100%" }}
                  resizeMode="cover"
                />
              ) : null}
            </View>
          ) : null}

          <View
            style={{
              width: 51,
              height: 68,
              transform: [{ rotate: "-5deg" }],
              shadowColor: "#0f172a",
              shadowOpacity: 0.25,
              shadowRadius: 6,
              shadowOffset: { width: 3, height: 4 },
              elevation: 5,
            }}
            className="overflow-hidden rounded-[4px] bg-black/5"
          >
            <RemoteImage
              source={{ uri: book.coverImage }}
              style={{ width: "100%", height: "100%" }}
              resizeMode="cover"
            />
          </View>

          <View className="flex-1">
            <RupeeText className="font-saansBold text-xs uppercase tracking-wider text-light-primary">
              {isBundle ? "Batch + Book" : "Printed book"}
            </RupeeText>
            <RupeeText
              numberOfLines={2}
              className="mt-1 font-editorialMedium text-lg leading-6 tracking-tight text-black/90"
            >
              {isBundle && batch
                ? `${batch.title} + ${book.title}`
                : book.title}
            </RupeeText>
          </View>
        </Animated.View>

        {step === "delivery" ? (
          <>
            {/* 1. LOCATION: it sets the delivery charge */}
            <Section title="Where should we deliver?" delay={60}>
              <Pressable
                onPress={() => setIsMapOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={
                  location
                    ? "Change delivery location"
                    : "Choose delivery location"
                }
                className={`flex-row items-center gap-3 rounded-2xl border px-3 py-3.5 active:bg-light-primary/10 ${
                  errors.location || errors.address
                    ? "border-red-500"
                    : "border-light-primary/40 bg-light-primary/[.04]"
                }`}
              >
                <View className="h-10 w-10 items-center justify-center rounded-full bg-light-primary/10">
                  <Ionicons
                    name={location ? "location" : "map-outline"}
                    size={20}
                    color="#5749da"
                  />
                </View>

                <View className="flex-1">
                  {!location ? (
                    <>
                      <RupeeText className="font-saansSemiBold text-sm text-black/85">
                        Choose on the map
                      </RupeeText>
                      <RupeeText className="mt-0.5 font-saansMedium text-xs text-black/45">
                        Search, or tap the spot
                      </RupeeText>
                    </>
                  ) : findingAddress ? (
                    <RupeeText className="font-saansMedium text-sm text-black/50">
                      Finding the address...
                    </RupeeText>
                  ) : (
                    <>
                      <RupeeText
                        numberOfLines={2}
                        className="font-saansSemiBold text-sm text-black/85"
                      >
                        {delivery.address}
                      </RupeeText>
                      <RupeeText className="mt-0.5 font-saansMedium text-xs text-black/50">
                        {delivery.city}
                      </RupeeText>
                    </>
                  )}
                </View>

                <RupeeText className="font-saansBold text-xs text-light-primary">
                  {location ? "CHANGE" : "OPEN MAP"}
                </RupeeText>
              </Pressable>

              {errors.location || errors.address ? (
                <RupeeText className="mt-1.5 font-saansMedium text-xs text-red-600">
                  {errors.location ?? errors.address}
                </RupeeText>
              ) : null}

              {location ? (
                <DeliveryBadge
                  charge={shipping.charge}
                  failed={Boolean(shipping.quote.error)}
                />
              ) : (
                <RupeeText className="mt-2 font-saansMedium text-xs text-black/45">
                  Pin your location to see the delivery charge.
                </RupeeText>
              )}

              {location && shipping.quote.error ? (
                <Pressable
                  onPress={() => void shipping.quote.refetch()}
                  className="mt-2 rounded-xl bg-red-50 px-3 py-2.5"
                >
                  <RupeeText className="font-saansMedium text-xs leading-5 text-red-700">
                    Could not get the delivery charge.{" "}
                    <RupeeText className="font-saansBold underline">
                      Try again
                    </RupeeText>
                  </RupeeText>
                </Pressable>
              ) : null}
            </Section>

            {/* 2. RECEIVER */}
            <Section title="Receiver" delay={90}>
              <Field
                label="Full name"
                value={delivery.name}
                onChangeText={update("name")}
                error={errors.name}
                autoComplete="name"
                textContentType="name"
              />
              <Field
                label="Phone"
                value={delivery.phone}
                onChangeText={update("phone")}
                error={errors.phone}
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                placeholder="98XXXXXXXX"
              />
              <Field
                label="House, landmark or directions (optional)"
                value={delivery.note ?? ""}
                onChangeText={update("note")}
                placeholder="e.g. Blue gate, opposite the school"
                multiline
              />
            </Section>

            {/* COPIES (a book on its own) */}
            {!isBundle ? (
              <Section title="Copies" delay={40}>
                <View className="flex-row items-center justify-between">
                  <RupeeText className="font-saansMedium text-sm text-black/55">
                    {formatNpr(bookPrice)} each
                  </RupeeText>
                  <View className="flex-row items-center gap-3">
                    <StepButton
                      icon="remove"
                      disabled={quantity <= 1}
                      onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                    />
                    <RupeeText className="min-w-[24px] text-center font-saansBold text-lg text-black/85">
                      {quantity}
                    </RupeeText>
                    <StepButton
                      icon="add"
                      disabled={quantity >= MAX_COPIES}
                      onPress={() =>
                        setQuantity((q) => Math.min(MAX_COPIES, q + 1))
                      }
                    />
                  </View>
                </View>
              </Section>
            ) : null}

            {/* 3. HOW TO PAY (a book on its own) */}
            {!isBundle && (
              <Section title="Payment" delay={110}>
                <View accessibilityRole="radiogroup" className="gap-2.5">
                  <PayOption
                    selected={paymentMode === "ONLINE"}
                    onSelect={() => setPaymentMode("ONLINE")}
                    icon="card-outline"
                    title="Pay online"
                    note={
                      book.freeDelivery
                        ? "Free delivery"
                        : `${book.onlineDeliveryDiscountPercent ?? 10}% off delivery`
                    }
                    positive
                  />
                  {book.codEnabled !== false ? (
                    <PayOption
                      selected={paymentMode === "COD"}
                      onSelect={() => setPaymentMode("COD")}
                      icon="cash-outline"
                      title="Cash on delivery"
                      note={
                        book.freeDelivery
                          ? "Free delivery"
                          : `Delivery +${book.codDeliverySurchargePercent ?? 5}%`
                      }
                    />
                  ) : null}
                </View>
              </Section>
            )}

            {/* SUMMARY */}
            <Section title="Order summary" delay={120}>
              {isBundle ? (
                <>
                  <Row label="Batch" value={formatNpr(batchPrice)} />
                  <Row label="Book" value={formatNpr(bookPrice)} />
                  {savings > 0 ? (
                    <Row
                      label="Bundle discount"
                      value={`- ${formatNpr(savings)}`}
                      valueClassName="text-green-600"
                    />
                  ) : null}
                </>
              ) : (
                <Row
                  label={`Book × ${copies}`}
                  value={formatNpr(bookPrice * copies)}
                />
              )}
              <Row
                label="Delivery"
                value={
                  !location
                    ? "Pick location"
                    : !shipping.ready
                      ? "Calculating…"
                      : deliveryCharge > 0
                        ? formatNpr(deliveryCharge)
                        : "Free"
                }
                valueClassName={
                  location && deliveryCharge === 0 ? "text-green-600" : ""
                }
              />
              {esewaDiscount > 0 ? (
                <Animated.View
                  entering={FadeInDown.duration(260)}
                  exiting={FadeOutUp.duration(180)}
                >
                  <Row
                    label="eSewa discount"
                    value={`- ${formatNpr(esewaDiscount)}`}
                    valueClassName="text-green-600"
                  />
                </Animated.View>
              ) : null}

              <View className="my-3 h-px bg-black/5" />

              <View className="flex-row items-center justify-between">
                <RupeeText className="font-saansBold text-xl text-black">
                  Total
                </RupeeText>
                <CountingPriceTag
                  amount={finalTotal}
                  countOnMount={false}
                  className="font-saansBold text-[1.6rem] text-light-primary"
                />
              </View>
            </Section>
          </>
        ) : (
          <>
            <Pressable
              onPress={goBackToDelivery}
              disabled={isCreatingPurchase}
              accessibilityRole="button"
              hitSlop={8}
              className="mb-4 flex-row items-center gap-1.5 self-start"
            >
              <Ionicons name="arrow-back" size={15} color="#5749da" />
              <RupeeText className="font-saansSemiBold text-sm text-light-primary">
                Back to delivery
              </RupeeText>
            </Pressable>

            {paymentMode === "COD" ? (
              <>
                {/* CASH ON DELIVERY: review, then place the order */}
                <Section title="Confirm your order" delay={60}>
                  <RupeeText className="-mt-2 mb-4 font-saansMedium text-sm text-black/50">
                    Nothing to pay now. You pay the courier when the book
                    arrives.
                  </RupeeText>
                  <View className="gap-2 rounded-2xl border border-black/[.08] p-4">
                    <RupeeText className="font-saansBold text-[11px] text-black/45">
                      DELIVER TO
                    </RupeeText>
                    <RupeeText className="font-saansSemiBold text-sm text-black/85">
                      {delivery.name}
                    </RupeeText>
                    <View className="flex-row items-start gap-2">
                      <Ionicons
                        name="call-outline"
                        size={14}
                        color="rgba(0,0,0,0.4)"
                        style={{ marginTop: 2 }}
                      />
                      <RupeeText className="flex-1 font-saansMedium text-sm text-black/60">
                        {delivery.phone}
                      </RupeeText>
                    </View>
                    <View className="flex-row items-start gap-2">
                      <Ionicons
                        name="location-outline"
                        size={14}
                        color="rgba(0,0,0,0.4)"
                        style={{ marginTop: 2 }}
                      />
                      <RupeeText className="flex-1 font-saansMedium text-sm leading-5 text-black/60">
                        {[delivery.address, delivery.city]
                          .filter(Boolean)
                          .join(", ")}
                        {delivery.note?.trim()
                          ? ` · ${delivery.note.trim()}`
                          : ""}
                      </RupeeText>
                    </View>
                  </View>
                  <View className="mt-3 flex-row items-center justify-between rounded-2xl bg-amber-50 px-4 py-3.5">
                    <View className="flex-row items-center gap-2">
                      <Ionicons name="cash-outline" size={17} color="#92400e" />
                      <RupeeText className="font-saansSemiBold text-sm text-amber-900">
                        Due on delivery
                      </RupeeText>
                    </View>
                    <PriceTag
                      amount={total}
                      className="font-saansBold text-lg text-black/90"
                    />
                  </View>
                </Section>
              </>
            ) : (
              <>
                {/* SUMMARY */}
                <Section title="Order summary" delay={120}>
                  {isBundle ? (
                    <>
                      <Row label="Batch" value={formatNpr(batchPrice)} />
                      <Row label="Book" value={formatNpr(bookPrice)} />
                      {savings > 0 ? (
                        <Row
                          label="Bundle discount"
                          value={`- ${formatNpr(savings)}`}
                          valueClassName="text-green-600"
                        />
                      ) : null}
                    </>
                  ) : (
                    <Row
                      label={`Book × ${copies}`}
                      value={formatNpr(bookPrice * copies)}
                    />
                  )}
                  <Row
                    label="Delivery"
                    value={
                      !location
                        ? "Pick location"
                        : !shipping.ready
                          ? "Calculating…"
                          : deliveryCharge > 0
                            ? formatNpr(deliveryCharge)
                            : "Free"
                    }
                    valueClassName={
                      location && deliveryCharge === 0 ? "text-green-600" : ""
                    }
                  />
                  {esewaDiscount > 0 ? (
                    <Animated.View
                      entering={FadeInDown.duration(260)}
                      exiting={FadeOutUp.duration(180)}
                    >
                      <Row
                        label="eSewa discount"
                        value={`- ${formatNpr(esewaDiscount)}`}
                        valueClassName="text-green-600"
                      />
                    </Animated.View>
                  ) : null}

                  <View className="my-3 h-px bg-black/5" />

                  <View className="flex-row items-center justify-between">
                    <RupeeText className="font-saansBold text-xl text-black">
                      Total
                    </RupeeText>
                    <CountingPriceTag
                      amount={finalTotal}
                      countOnMount={false}
                      className="font-saansBold text-[1.6rem] text-light-primary"
                    />
                  </View>
                </Section>

                {paymentMode === "ONLINE" && (
                  <PaymentMethodSelector
                    value={paymentSelection}
                    groups={instruments}
                    isLoading={isLoadingInstruments}
                    isError={Boolean(instrumentsError)}
                    onChange={setPaymentSelection}
                    onRetry={() => void refetchInstruments()}
                  />
                )}
              </>
            )}
          </>
        )}
      </KeyboardAwareScrollView>

      {!isKeyboardVisible ? (
        <View
          className="border-t border-light-primary/25 bg-white px-5 pt-4"
          style={{ paddingBottom: Math.max(bottomInset, 16) }}
        >
          {step === "delivery" ? (
            <View className="flex-row items-center gap-4">
              <View className="flex-1">
                <CountingPriceTag
                  amount={total}
                  countOnMount={false}
                  className="font-saansBold text-xl text-black/90"
                />
                <RupeeText
                  numberOfLines={1}
                  className="font-saansMedium text-[11px] text-black/45"
                >
                  {!location
                    ? "Pin your location to see delivery"
                    : !shipping.ready
                      ? shipping.quote.error
                        ? "Delivery charge unavailable"
                        : "Calculating delivery…"
                      : deliveryCharge > 0
                        ? `Incl. ${shipping.approximate ? "about " : ""}${formatNpr(deliveryCharge)} delivery`
                        : "Free delivery"}
                </RupeeText>
              </View>
              <Button
                variant="blockPrimary"
                radius="full"
                title={
                  !location
                    ? "Pin location"
                    : paymentMode === "COD"
                      ? "Review order"
                      : "Continue"
                }
                disabled={!canGoToPayment}
                onPress={goToPayment}
                className={`px-7 ${!canGoToPayment ? "opacity-40" : ""}`}
                textClassName="uppercase !font-saansBold text-sm"
              />
            </View>
          ) : (
            <>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: acceptedTerms }}
                onPress={() => setAcceptedTerms((current) => !current)}
                className="mb-4 flex-row items-center gap-3 px-1"
              >
                <View
                  className={`h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                    acceptedTerms
                      ? "border-light-primary bg-light-primary"
                      : "border-black/20 bg-white"
                  }`}
                >
                  {acceptedTerms ? (
                    <Ionicons name="checkmark" size={17} color="#ffffff" />
                  ) : null}
                </View>

                <RupeeText className="flex-1 font-saansMedium text-sm leading-5 text-black/45">
                  I accept the{" "}
                  <RupeeText
                    onPress={(event) => {
                      event.stopPropagation();
                      setShowTerms(true);
                    }}
                    className="font-saansBold text-light-primary underline"
                  >
                    Terms & Conditions
                  </RupeeText>{" "}
                  of NK 1st Education.
                </RupeeText>
              </Pressable>

              <TermsModal
                visible={showTerms}
                onClose={() => setShowTerms(false)}
                onAgree={() => {
                  setAcceptedTerms(true);
                  setShowTerms(false);
                }}
              />

              <View className="w-full items-center">
                <Button
                  variant="blockPrimary"
                  radius="full"
                  title={
                    isCreatingPurchase
                      ? "Preparing Order..."
                      : paymentMode === "COD"
                        ? "Place order"
                        : isEsewaInstrument(paymentSelection?.instrument)
                          ? "Continue to eSewa"
                          : "Pay now"
                  }
                  disabled={!canContinue}
                  onPress={handlePayment}
                  className={`w-[85%] ${!canContinue ? "opacity-40" : ""}`}
                  textClassName="uppercase !font-saansBold text-sm"
                />
              </View>
            </>
          )}
        </View>
      ) : null}

      <Modal
        visible={isMapOpen}
        animationType="slide"
        onRequestClose={() => setIsMapOpen(false)}
      >
        <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
          <View className="flex-row items-center gap-3 px-4 pb-3 pt-2">
            <Pressable
              onPress={() => setIsMapOpen(false)}
              accessibilityRole="button"
              accessibilityLabel="Close map"
              hitSlop={8}
              className="h-10 w-10 items-center justify-center rounded-full bg-black/[.05]"
            >
              <Ionicons name="close" size={20} color="rgba(0,0,0,0.7)" />
            </Pressable>
            <View className="flex-1">
              <RupeeText className="font-editorialMedium text-xl tracking-tight text-black/90">
                Delivery location
              </RupeeText>
              <RupeeText className="font-saansMedium text-xs text-black/45">
                Tap the map where the book should go
              </RupeeText>
            </View>
          </View>

          <View className="px-4">
            <View className="mb-2.5 flex-row items-center gap-2">
              <View className="h-12 flex-1 flex-row items-center rounded-xl border border-black/10 bg-light-secondary px-3">
                <Ionicons name="search" size={17} color="rgba(0,0,0,0.4)" />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onSubmitEditing={runSearch}
                  returnKeyType="search"
                  placeholder="Search your area, e.g. Baneshwor"
                  placeholderTextColor="rgba(0,0,0,0.4)"
                  className="ml-2 flex-1 font-saansRegular text-[15px] text-black"
                />
              </View>
              <Pressable
                onPress={runSearch}
                disabled={isSearching || searchQuery.trim().length < 3}
                className={`h-12 items-center justify-center rounded-xl bg-light-primary px-4 ${
                  isSearching || searchQuery.trim().length < 3
                    ? "opacity-40"
                    : ""
                }`}
              >
                {isSearching ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <RupeeText className="font-saansBold text-sm text-white">
                    Find
                  </RupeeText>
                )}
              </Pressable>
            </View>

            {searchResults ? (
              <Animated.View
                entering={FadeIn.duration(180)}
                className="mb-3 overflow-hidden rounded-xl border border-black/10"
              >
                {searchResults.length === 0 ? (
                  <RupeeText className="px-3 py-3 font-saansMedium text-sm text-black/50">
                    No places found in Nepal. Try another name, or tap the map.
                  </RupeeText>
                ) : (
                  searchResults.map((result, index) => (
                    <Pressable
                      key={`${result.point.lat},${result.point.lng}`}
                      onPress={() => {
                        pickSpot(result.point, result.place);
                        setSearchResults(null);
                      }}
                      className={`flex-row items-center gap-2.5 px-3 py-3 active:bg-light-primary/10 ${
                        index > 0 ? "border-t border-black/5" : ""
                      }`}
                    >
                      <Ionicons
                        name="location-outline"
                        size={17}
                        color="#5749da"
                      />
                      <RupeeText
                        numberOfLines={2}
                        className="flex-1 font-saansMedium text-sm text-black/75"
                      >
                        {result.place.label}
                      </RupeeText>
                    </Pressable>
                  ))
                )}
              </Animated.View>
            ) : null}
          </View>

          <View style={{ flex: 1 }}>
            <DeliveryMapPicker
              key={isMapOpen ? "open" : "closed"}
              value={location}
              onPick={(point) => pickSpot(point)}
            />
          </View>

          <View
            className="border-t border-black/5 bg-white px-4 pt-3"
            style={{ paddingBottom: Math.max(insets.bottom, 14) }}
          >
            <View className="mb-3 flex-row items-start gap-2.5">
              <Ionicons
                name="location"
                size={18}
                color={location ? "#5749da" : "rgba(0,0,0,0.3)"}
                style={{ marginTop: 1 }}
              />
              <View className="flex-1">
                <RupeeText
                  numberOfLines={2}
                  className="font-saansSemiBold text-sm text-black/80"
                >
                  {!location
                    ? "No spot pinned yet"
                    : findingAddress
                      ? "Finding the address..."
                      : delivery.address}
                </RupeeText>
                {location && !findingAddress ? (
                  <RupeeText className="mt-0.5 font-saansMedium text-xs text-black/50">
                    {delivery.city}
                    {"  ·  "}
                    {shipping.charge === 0
                      ? "Free delivery"
                      : shipping.charge === null
                        ? shipping.quote.error
                          ? "Delivery quote unavailable"
                          : "Calculating delivery…"
                        : `Delivery ${formatNpr(deliveryCharge)}`}
                  </RupeeText>
                ) : null}
              </View>
            </View>

            <Button
              variant="blockPrimary"
              radius="full"
              title="Use this location"
              disabled={!location || findingAddress}
              onPress={() => setIsMapOpen(false)}
              className={`w-full ${!location || findingAddress ? "opacity-40" : ""}`}
              textClassName="uppercase !font-saansBold text-sm"
            />
          </View>
        </View>
      </Modal>

      <EsewaEpayModal
        paymentData={esewaEpay}
        onClose={() => setEsewaEpay(null)}
      />

      <PaymentGatewayModal
        visible={paymentFormData !== null}
        paymentData={paymentFormData}
        onClose={() => setPaymentFormData(null)}
        successPath={successPath}
      />
    </View>
  );
}

/** The delivery charge for the pinned spot, with a flowing gradient border. */
function DeliveryBadge({
  charge,
  failed,
}: {
  charge: number | null;
  failed: boolean;
}) {
  const tone =
    charge === null
      ? {
          colors: ["#f59e0b", "#fde68a", "#fb923c", "#fef3c7"],
          background: "#fffbeb",
          icon: "#f59e0b",
          label: "text-amber-800",
        }
      : charge === 0
        ? {
            colors: ["#16a34a", "#bbf7d0", "#14b8a6", "#dcfce7"],
            background: "#f0fdf4",
            icon: "#16a34a",
            label: "text-green-700",
          }
        : {
            colors: ["#5749da", "#c4b5fd", "#4579c8", "#f0abfc"],
            background: "#f6f5ff",
            icon: "#5749da",
            label: "text-black/55",
          };

  return (
    <GradientBorder
      colors={tone.colors}
      background={tone.background}
      style={{ alignSelf: "flex-start", marginTop: 10 }}
    >
      <View
        style={{ height: 30, paddingLeft: 3, paddingRight: 14 }}
        className="flex-row items-center gap-2"
      >
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: tone.icon,
          }}
          className="items-center justify-center"
        >
          <MaterialCommunityIcons
            name="truck-delivery-outline"
            size={14}
            color="#ffffff"
          />
        </View>
        {charge === null ? (
          <RupeeText className={`font-saansSemiBold text-xs ${tone.label}`}>
            {failed ? "Delivery charge unavailable" : "Calculating delivery…"}
          </RupeeText>
        ) : charge === 0 ? (
          <RupeeText className={`font-saansSemiBold text-xs ${tone.label}`}>
            Free delivery
          </RupeeText>
        ) : (
          <>
            <RupeeText className={`font-saansMedium text-xs ${tone.label}`}>
              Delivery
            </RupeeText>
            <PriceTag
              amount={charge}
              className="font-saansBold text-[13px] text-black/90"
            />
          </>
        )}
      </View>
    </GradientBorder>
  );
}

/** A way to pay, as a card that works like a radio button. */
function PayOption({
  selected,
  onSelect,
  icon,
  title,
  note,
  positive = false,
}: {
  selected: boolean;
  onSelect: () => void;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  note: string;
  positive?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onSelect}
      className={`flex-row items-center gap-3 rounded-2xl border p-3.5 ${
        selected
          ? "border-light-primary bg-light-primary/[.05]"
          : "border-black/10"
      }`}
    >
      <View
        style={{ width: 36, height: 36, borderRadius: 10 }}
        className={`items-center justify-center ${
          selected ? "bg-light-primary" : "bg-black/[.05]"
        }`}
      >
        <Ionicons
          name={icon}
          size={18}
          color={selected ? "#ffffff" : "rgba(0,0,0,0.5)"}
        />
      </View>
      <View className="flex-1">
        <RupeeText className="font-saansSemiBold text-sm text-black/85">
          {title}
        </RupeeText>
        <RupeeText
          className={`mt-0.5 font-saansMedium text-xs ${
            positive ? "text-green-700" : "text-black/50"
          }`}
        >
          {note}
        </RupeeText>
      </View>
      <View
        style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2 }}
        className={`items-center justify-center ${
          selected ? "border-light-primary" : "border-black/20"
        }`}
      >
        {selected ? (
          <View
            style={{ width: 8, height: 8, borderRadius: 4 }}
            className="bg-light-primary"
          />
        ) : null}
      </View>
    </Pressable>
  );
}

function Section({
  title,
  delay = 0,
  children,
}: {
  title: string;
  delay?: number;
  children: React.ReactNode;
}) {
  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(320)}
      className="mb-5 rounded-3xl border border-black/5 bg-white px-5 py-5 shadow-custom-1"
    >
      <RupeeText className="mb-4 font-editorialMedium text-lg tracking-tighter text-dark-primary">
        {title}
      </RupeeText>
      {children}
    </Animated.View>
  );
}

function Field({
  label,
  error,
  multiline,
  ...props
}: TextInputProps & { label: string; error?: string }) {
  return (
    <View className="mb-3">
      <RupeeText className="mb-1.5 font-saansMedium text-sm text-black/70">
        {label}
      </RupeeText>
      <TextInput
        {...props}
        multiline={multiline}
        placeholderTextColor="rgba(0,0,0,0.4)"
        style={[
          { fontSize: 15 },
          multiline
            ? { minHeight: 76, textAlignVertical: "top", paddingTop: 12 }
            : null,
        ]}
        className={`rounded-xl border bg-light-secondary px-4 font-saansRegular text-black ${
          multiline ? "pb-3" : "h-12"
        } ${error ? "border-red-500" : "border-black/10"}`}
      />
      {error ? (
        <RupeeText className="mt-1 font-saansMedium text-xs text-red-600">
          {error}
        </RupeeText>
      ) : null}
    </View>
  );
}

function Row({
  label,
  value,
  valueClassName = "",
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <View className="mb-2.5 flex-row items-center justify-between gap-5">
      <RupeeText className="font-saansMedium text-sm text-black/45">
        {label}
      </RupeeText>
      <RupeeText
        className={`font-saansSemiBold text-sm text-black/80 ${valueClassName}`}
      >
        {value}
      </RupeeText>
    </View>
  );
}

function StepButton({
  icon,
  disabled,
  onPress,
}: {
  icon: "add" | "remove";
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={icon === "add" ? "More copies" : "Fewer copies"}
      className={`h-9 w-9 items-center justify-center rounded-full border border-light-primary/30 bg-light-primary/5 active:bg-light-primary/15 ${
        disabled ? "opacity-35" : ""
      }`}
    >
      <Ionicons name={icon} size={18} color="#5749da" />
    </Pressable>
  );
}
