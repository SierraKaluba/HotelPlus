import React from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "expo-router/build/react-navigation/bottom-tabs/types";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";


const ACTIVE = "#D3B17A";
const INACTIVE = "#9B8D83";
const BACKGROUND = "#110E11";
const BAR_COLOR = "#161216";
const BAR_HEIGHT = 72;
const BUTTON_SIZE = 58;
const NOTCH_WIDTH = 82;
const NOTCH_HEIGHT = 34;

type IconName = "home" | "cards" | "add" | "transactions" | "profile";

function TabIcon({ name, color }: { name: IconName; color: string }) {
  const common = { stroke: color, strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <Svg width={23} height={23} viewBox="0 0 24 24" fill="none">
      {name === "home" && <><Path d="M3.5 10.5 12 3l8.5 7.5v8a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2v-8Z" {...common} /><Path d="M9.2 20.5v-5.2h5.6v5.2" {...common} /></>}
      {name === "cards" && <><Path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h12a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 18 19H6a2.5 2.5 0 0 1-2.5-2.5v-9Z" {...common} /><Path d="M3.5 9.5h17M7 14h3" {...common} /></>}
      {name === "add" && <Path d="M12 5v14M5 12h14" {...common} strokeWidth={2} />}
      {name === "transactions" && <Path d="M5 7h13M15 4l3 3-3 3M19 17H6M9 14l-3 3 3 3" {...common} />}
      {name === "profile" && <Path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 21a7.5 7.5 0 0 1 15 0" {...common} />}
    </Svg>
  );
}

function iconFor(route: string): IconName {
  if (route === "cards") return "cards";
  if (route === "add-funds") return "add";
  if (route === "transactions") return "transactions";
  if (route === "profile") return "profile";
  return "home";
}

function TabItem({
  label,
  icon,
  focused,
  width,
  onPress,
  onLongPress,
}: {
  label: string;
  icon: IconName;
  focused: boolean;
  width: number;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const labelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(focused ? 1 : 0, [0, 1], [INACTIVE, ACTIVE]),
  }));

  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: focused }} onPress={onPress} onLongPress={onLongPress} style={[styles.tab, { width }]}>
      <View style={styles.iconSlot}>
        <View style={{ opacity: focused ? 0 : 1 }}><TabIcon name={icon} color={INACTIVE} /></View>
      </View>
      <Animated.Text numberOfLines={1} style={[styles.label, labelStyle, focused && styles.activeLabel]}>{label}</Animated.Text>
    </Pressable>
  );
}

function MovingElement({ index, tabWidth, kind, icon }: { index: number; tabWidth: number; kind: "button" | "notch"; icon?: IconName }) {
  const progress = useSharedValue(index);
  React.useEffect(() => {
    progress.value = withSpring(index, { damping: 18, stiffness: 180, mass: 0.7 });
  }, [index, progress]);
  const size = kind === "button" ? BUTTON_SIZE : NOTCH_WIDTH;
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.value * tabWidth + tabWidth / 2 - size / 2 }],
  }));

  if (kind === "notch") {
    return <Animated.View pointerEvents="none" style={[styles.notch, animatedStyle]}><Svg width={NOTCH_WIDTH} height={NOTCH_HEIGHT} viewBox={`0 0 ${NOTCH_WIDTH} ${NOTCH_HEIGHT}`}><Path d={`M0 0h10c8 0 11 28 ${NOTCH_WIDTH / 2} 28S${NOTCH_WIDTH - 18} 0 ${NOTCH_WIDTH - 10} 0h10v${NOTCH_HEIGHT}H0Z`} fill={BACKGROUND} /></Svg></Animated.View>;
  }

  return <Animated.View style={[styles.floatingButton, animatedStyle]}><TabIcon name={icon ?? "add"} color={ACTIVE} /></Animated.View>;
}

export default function BottomTabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const tabWidth = width / state.routes.length;
  const activeIcon = iconFor(state.routes[state.index].name);

  return (
    <View style={[styles.container, { height: BAR_HEIGHT + insets.bottom, paddingBottom: insets.bottom }]}>
      <View style={styles.bar}>
        <MovingElement index={state.index} tabWidth={tabWidth} kind="notch" />
        <MovingElement index={state.index} tabWidth={tabWidth} kind="button" icon={activeIcon} />
        <View style={styles.tabs}>
          {state.routes.map((route, index) => {
            const options = descriptors[route.key].options;
            const label = typeof options.tabBarLabel === "string" ? options.tabBarLabel : options.title ?? route.name;
            const focused = state.index === index;
            const onPress = () => {
              if (!focused) navigateToTab(route.key);
            };
            return <TabItem key={route.key} label={label} icon={iconFor(route.name)} focused={focused} width={tabWidth} onPress={onPress} onLongPress={() => undefined} />;
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: "absolute", right: 0, bottom: 0, left: 0, backgroundColor: BAR_COLOR },
  bar: { flex: 1, backgroundColor: BAR_COLOR, borderTopLeftRadius: 30, borderTopRightRadius: 30, shadowColor: "#000000", shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.35, shadowRadius: 16, elevation: 16 },
  tabs: { flex: 1, flexDirection: "row", alignItems: "flex-end", paddingBottom: 9 },
  tab: { height: 58, alignItems: "center", justifyContent: "flex-end" },
  iconSlot: { height: 29, alignItems: "center", justifyContent: "center" },
  label: { marginTop: 4, fontSize: 10, fontWeight: "500" },
  activeLabel: { fontWeight: "800" },
  notch: { position: "absolute", top: 0, left: 0, width: NOTCH_WIDTH, height: NOTCH_HEIGHT, zIndex: 2 },
  floatingButton: { position: "absolute", top: -29, left: 0, zIndex: 5, width: BUTTON_SIZE, height: BUTTON_SIZE, borderRadius: BUTTON_SIZE / 2, backgroundColor: BAR_COLOR, borderWidth: 1, borderColor: "#705741", alignItems: "center", justifyContent: "center", shadowColor: "#000000", shadowOffset: { width: 0, height: 7 }, shadowOpacity: 0.35, shadowRadius: 10, elevation: 12 },
});
