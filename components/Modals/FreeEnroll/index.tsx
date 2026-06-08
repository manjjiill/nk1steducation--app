import React from "react";
import { Image, View } from "react-native";
import { ConfirmationModal } from "../../ui/ConfirmationModal";
import { P } from "../../ui/Typography";
import FreeEnrollIcon from "../../../assets/images/free-enroll.svg";

type FreeEnrollModalProps = {
  visible: boolean;
  batchTitle?: string;
  isLoading?: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
};

export function FreeEnrollModal({
  visible,
  batchTitle,
  isLoading = false,
  onClose,
  onConfirm,
}: FreeEnrollModalProps) {
  return (
    <ConfirmationModal
      visible={visible}
      title="Free Enroll"
      confirmText="Enroll Now"
      cancelText="Cancel"
      confirmLoading={isLoading}
      onClose={onClose}
      onCancel={onClose}
      onConfirm={onConfirm}
    >
      <View className="items-center">
        <View className="w-full mb-[2.5rem] items-center">
          <FreeEnrollIcon width="100%" height={220} />
        </View>

        <P className="text-center text-base mb-5 font-saansMedium tracking-tight leading-6 text-black/70">
          You are about to enroll in
          {batchTitle ? ` "${batchTitle}"` : " this batch"} for free.
        </P>

        <P className="text-center text-base font-saansMedium tracking-tight leading-5 text-black/50">
          Once enrolled, this batch will be added to your purchased batches.
        </P>
      </View>
    </ConfirmationModal>
  );
}
