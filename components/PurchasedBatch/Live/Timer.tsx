import React, { useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";

type Props = {
  startTime: string | Date;
  durationInMinutes: number;
};

const getTimeLeft = (targetTime: Date) => {
  const now = new Date().getTime();
  const distance = targetTime.getTime() - now;

  if (distance <= 0) return null;

  const hours = Math.floor(distance / (1000 * 60 * 60));
  const minutes = Math.floor((distance / (1000 * 60)) % 60);
  const seconds = Math.floor((distance / 1000) % 60);

  return { hours, minutes, seconds };
};

const Timer: React.FC<Props> = ({ startTime, durationInMinutes }) => {
  const classStartTime = useMemo(() => new Date(startTime), [startTime]);

  const classEndTime = useMemo(() => {
    return new Date(classStartTime.getTime() + durationInMinutes * 60 * 1000);
  }, [classStartTime, durationInMinutes]);

  const [timeLeft, setTimeLeft] = useState(() => getTimeLeft(classStartTime));
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      const currentTime = new Date();

      setNow(currentTime);
      setTimeLeft(getTimeLeft(classStartTime));
    }, 1000);

    return () => clearInterval(interval);
  }, [classStartTime]);

  const isLive = now >= classStartTime && now <= classEndTime;
  const isEnded = now > classEndTime;

  if (isLive) {
    return;
  }

  return (
    <View className="rounded-2xl bg-light-accent px-4 py-[2.5rem] flex flex-col items-center justify-center">
      {isEnded ? (
        <>
          <Text className="mb-1 uppercase tracking-wider text-center text-xs font-saansSemiBold text-white">
            Live class
          </Text>

          <Text className="text-center capitalize text-[2rem] font-saansRegular tracking-tighter text-white">
            Class ended
          </Text>
        </>
      ) : (
        <>
          <Text className="mb-1 uppercase tracking-wider text-center text-xs font-saansSemiBold text-white">
            Live class starts in
          </Text>

          <Text className="text-center text-[4rem] font-saansRegular tracking-tighter text-white">
            {String(timeLeft?.hours ?? 0).padStart(2, "0")}:
            {String(timeLeft?.minutes ?? 0).padStart(2, "0")}:
            {String(timeLeft?.seconds ?? 0).padStart(2, "0")}
          </Text>
        </>
      )}
    </View>
  );
};

export default Timer;
