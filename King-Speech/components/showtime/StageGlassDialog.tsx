import React from "react";
import { View, Text, StyleSheet, Pressable, Modal, ViewStyle, TextInput, Platform, type TextInputProps } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useTheme } from "@/context/ThemeContext";
import { rs } from "@/lib/responsive";

/** Colours of the one dialog card — reuse them for any pop-up surface. */
export function dialogColors(isDark: boolean) {
  return {
    card: isDark ? "#212123" : "#FFFFFF",
    msg: isDark ? "rgba(240,238,233,0.6)" : "rgba(38,38,40,0.55)",
    secondary: isDark ? "#3A3A3C" : "#EFEFEF",
    primary: isDark ? "#F0EEE9" : "#262628",
    primaryInk: isDark ? "#141416" : "#FFFFFF",
    danger: "#E5483B",
    field: isDark ? "#2C2C2E" : "#F4F4F4",
  };
}

/** Text field for dialogs that ask for a value (rename, name, …). */
export function DialogInput(props: TextInputProps) {
  const { theme, themeMode } = useTheme();
  const c = dialogColors(themeMode === "dark");
  return (
    <TextInput
      placeholderTextColor={c.msg}
      {...props}
      style={[styles.input, { backgroundColor: c.field, color: theme.text }, props.style]}
    />
  );
}

/**
 * The app's one dialog card (Show Time pop-ups, AppDialog, appAlert): a solid
 * rounded card with a centred title and grey message, pill buttons without
 * outlines — grey secondary, solid ink primary, red danger.
 */
export type GlassBtnVariant = "primary" | "secondary" | "link" | "danger";

export interface GlassBtn {
  label: string;
  onPress: () => void;
  variant?: GlassBtnVariant;
  /** Optional node after the label (e.g. a cost + coin). Pass a function to
   *  get the button's own text colour, so it always reads on its fill. */
  trailing?: React.ReactNode | ((ink: string) => React.ReactNode);
  /** Inactive (e.g. not enough coins): secondary look, not pressable. */
  disabled?: boolean;
}

export default function StageGlassDialog({
  visible,
  title,
  message,
  icon,
  buttons,
  stacked = false,
  onRequestClose,
  dismissOnBackdrop = true,
  placement = "center",
  overlay = 0.78,
  children,
  align = "center",
}: {
  visible: boolean;
  title: string;
  message?: string;
  icon?: React.ReactNode;
  buttons: GlassBtn[];
  /** Buttons one under another, hugging their label (Послушай себя). */
  stacked?: boolean;
  onRequestClose?: () => void;
  dismissOnBackdrop?: boolean;
  /** "lower" sits the card in the lower half (the stage hint). */
  placement?: "center" | "lower";
  /** How much the screen behind the card is dimmed (0 = not at all). */
  overlay?: number;
  /** Extra content between the message and the buttons (e.g. a cost row). */
  children?: React.ReactNode;
  /** "left" for long help text (title stays centred). */
  align?: "center" | "left";
}) {
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  // Reference style: a solid card, centred title + grey message, pill buttons
  // with no outlines — a light grey secondary next to a solid ink primary.
  const c = dialogColors(isDark);
  const cardFill = c.card;
  const msgColor = c.msg;
  const secFill = c.secondary;
  const primFill = c.primary;
  const primInk = c.primaryInk;

  const wrapStyle: ViewStyle =
    placement === "lower"
      ? { justifyContent: "flex-end", paddingBottom: "18%" as any }
      : { justifyContent: "center" };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onRequestClose}>
      <Animated.View
        entering={FadeIn.duration(160)}
        style={[styles.backdrop, wrapStyle, { backgroundColor: `rgba(20,20,22,${isDark ? overlay : overlay * 0.55})` }]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={dismissOnBackdrop ? onRequestClose : undefined} />
        <Animated.View entering={FadeIn.duration(180)} style={styles.shadowWrap}>
          <View style={[styles.card, { backgroundColor: cardFill }]}>
            {icon ? <View style={{ marginBottom: rs(2) }}>{icon}</View> : null}
            <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
            {message ? <Text style={[styles.message, { color: msgColor }, align === "left" && styles.left]}>{message}</Text> : null}
            {children}

            <View style={[stacked ? styles.btnsStacked : styles.btnsRow]}>
              {buttons.map((b, i) => {
                const v = b.variant ?? "primary";
                if (v === "link") {
                  return (
                    <Pressable key={i} onPress={b.onPress} hitSlop={6} style={({ pressed }) => [styles.link, { opacity: pressed ? 0.6 : 1 }]}>
                      <Text style={[styles.linkText, { color: msgColor }]}>{b.label}</Text>
                    </Pressable>
                  );
                }
                const danger = v === "danger" && !b.disabled;
                const primary = v === "primary" && !b.disabled;
                const btnInk = danger ? "#FFFFFF" : primary ? primInk : theme.text;
                return (
                  <Pressable
                    key={i}
                    onPress={b.disabled ? undefined : b.onPress}
                    disabled={b.disabled}
                    accessibilityState={{ disabled: !!b.disabled }}
                    style={({ pressed }) => [
                      stacked ? styles.btnFull : styles.btn,
                      { backgroundColor: danger ? c.danger : primary ? primFill : secFill },
                      { opacity: b.disabled ? 0.5 : pressed ? 0.85 : 1 },
                    ]}
                  >
                    <Text style={[styles.btnText, { color: btnInk }]}>{b.label}</Text>
                    {typeof b.trailing === "function" ? b.trailing(btnInk) : b.trailing ?? null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: "center", paddingHorizontal: 24 },
  shadowWrap: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 26,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  card: {
    borderRadius: 26,
    paddingTop: 24,
    paddingBottom: 16,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 8,
  },
  title: { fontFamily: "Geologica_700Bold", fontSize: 17, letterSpacing: -0.1, textAlign: "center", paddingHorizontal: 6 },
  message: { fontFamily: "Geologica_500Medium", fontSize: 14, lineHeight: 20, textAlign: "center", paddingHorizontal: 6 },
  left: { textAlign: "left", alignSelf: "stretch" },
  input: {
    alignSelf: "stretch",
    height: 48,
    borderRadius: 24,
    paddingHorizontal: 18,
    marginTop: 8,
    fontSize: 16,
    fontFamily: "Geologica_500Medium",
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : null),
  },
  btnsRow: { flexDirection: "row", gap: 10, alignSelf: "stretch", paddingTop: 14 },
  btnsStacked: { alignSelf: "stretch", gap: 8, paddingTop: 14 },
  btn: { flex: 1, minHeight: 46, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 24, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6 },
  btnFull: { alignSelf: "stretch", minHeight: 46, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 24, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6 },
  btnText: { fontFamily: "Geologica_700Bold", fontSize: 15, textAlign: "center" },
  link: { height: 40, paddingHorizontal: 20, alignItems: "center", justifyContent: "center", alignSelf: "center" },
  linkText: { fontFamily: "Geologica_500Medium", fontSize: 14 },
});
