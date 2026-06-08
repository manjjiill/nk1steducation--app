import React from "react";
import { View } from "react-native";
import { P } from "../../ui/Typography";
import Slider from "./Slider";

const Testimonials = () => {
  return (
    <View className="flex flex-col gap-y-[2rem]">
      <View className="flex flex-col items-center gap-y-0 justify-center">
        <View className="flex flex-row gap-2">
          <P className="!text-[2.5rem] !text-center !leading-[1.25] !font-editorialLight">
            Trusted By
          </P>
          <P className="!text-[2.5rem] !text-light-primary !text-center !leading-[1.25] !font-editorialRegular">
            Thousands
          </P>
        </View>
        <View className="flex flex-row gap-2">
          <P className="!text-[2.5rem] !text-center !leading-[1.25] !font-editorialLight ">
            Loved By
          </P>
          <P className="!text-[2.5rem] !text-light-primary !text-center !leading-[1.25] !font-editorialRegular">
            Many
          </P>
        </View>
      </View>

      <View>
        <Slider />
      </View>
    </View>
  );
};

export default Testimonials;
