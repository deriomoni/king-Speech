// «Настройки · Аккаунт» — Figma 313:4647.
import React, { useState } from "react";
import { appAlert } from "@/lib/appAlert";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Image,
  ActivityIndicator,
  } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "@/lib/haptics";
import { rs } from "@/lib/responsive";
import * as ImagePicker from "expo-image-picker";
import { MEMES } from "@/lib/memes";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { useGame } from "@/context/GameContext";
import { useLang, pickLang } from "@/context/LangContext";
import AppDialog, { type AppDialogButton } from "@/components/AppDialog";
import { ageSummary } from "@/lib/ageLabels";
import NameEditDialog from "@/components/account/NameEditDialog";
import PasswordConfirmDialog from "@/components/account/PasswordConfirmDialog";
import { storage as fbStorage, auth as fbAuth, firebaseConfigured } from "@/lib/firebase";

type DialogState = { title: string; message?: string; buttons: AppDialogButton[] } | null;

export default function AccountScreen() {
  const { theme, themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const { lang } = useLang();
  const insets = useSafeAreaInsets();
  const { user, signOut, saveProfile, setPhotoURL, deleteAccount, setGender } = useAuth();
  const [showGender, setShowGender] = useState(false);
  const GENDER_OPTS = [
    { id: "female" as const, label: pickLang(lang, { ru: "Женский / она", en: "Female / she", kk: "Әйел" }) },
    { id: "male" as const, label: pickLang(lang, { ru: "Мужской / он", en: "Male / he", kk: "Ер" }) },
    { id: "unspecified" as const, label: pickLang(lang, { ru: "Не указывать", en: "Prefer not to say", kk: "Көрсетпеймін" }) },
  ];
  const genderNow = GENDER_OPTS.find((g) => g.id === (user?.gender ?? "unspecified")) ?? GENDER_OPTS[2];
  const { resetProgress } = useGame();

  const [dialog, setDialog] = useState<DialogState>(null);
  // email accounts: password re-check before deletion
  const [pwdAsk, setPwdAsk] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [nameOpen, setNameOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const topPad = Platform.OS === "web" ? 54 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const ink = (a: number) => (isDark ? `rgba(240,238,233,${a})` : `rgba(38,38,40,${a})`);
  const stroke = isDark ? "rgba(240,238,233,0.06)" : "rgba(38,38,40,0.08)";

  const name = user?.name || (pickLang(lang, { ru: "Игрок", en: "Player", kk: "Ойыншы" }));
  const email = user?.email || "—";

  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/settings" as any);
  };

  const closeDialog = () => setDialog(null);

  // signed out: drop the app screens below (tabs) so back can't reach them
  const toWelcome = () => {
    try {
      if (router.canDismiss()) router.dismissAll();
    } catch {}
    router.replace("/(auth)/welcome");
  };

  // Same flow as the Profile tab's avatar «Галерея» option (pick → upload to
  // Firebase Storage → setPhotoURL, falling back to the local uri).
  const changePhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        appAlert(pickLang(lang, { ru: "Доступ к фото", en: "Photo access", kk: "Фотоға рұқсат" }), pickLang(lang, { ru: "Разреши доступ к галерее, чтобы установить аватар.", en: "Allow gallery access to set your avatar.", kk: "Аватар орнату үшін галереяға рұқсат беріңіз." }));
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      setUploading(true);
      try {
        if (firebaseConfigured && fbStorage && fbAuth?.currentUser) {
          try {
            const blob = await (await fetch(asset.uri)).blob();
            const path = storageRef(fbStorage, `avatars/${fbAuth.currentUser.uid}.jpg`);
            await uploadBytes(path, blob, { contentType: blob.type || "image/jpeg" });
            await setPhotoURL(await getDownloadURL(path));
          } catch (e) {
            console.warn("[account] avatar upload failed:", e);
            await setPhotoURL(asset.uri);
          }
        } else {
          await setPhotoURL(asset.uri);
        }
      } finally {
        setUploading(false);
      }
    } catch (e: any) {
      console.warn("[account] pick avatar failed:", e);
    }
  };

  const confirmSignOut = () =>
    setDialog({
      title: pickLang(lang, { ru: "Выйти из аккаунта?", en: "Sign out?", kk: "Аккаунттан шығасыз ба?" }),
      message: pickLang(lang, { ru: "Ты сможешь войти снова в любой момент.", en: "You can sign back in at any time.", kk: "Кез келген уақытта қайта кіре аласыз." }),
      buttons: [
        { label: pickLang(lang, { ru: "Отмена", en: "Cancel", kk: "Болдырмау" }), onPress: closeDialog },
        {
          label: pickLang(lang, { ru: "Выйти", en: "Sign out", kk: "Шығу" }),
          variant: "primary",
          onPress: async () => {
            closeDialog();
            await signOut();
            toWelcome();
          },
        },
      ],
    });

  const confirmReset = () =>
    setDialog({
      title: pickLang(lang, { ru: "Сбросить прогресс?", en: "Reset progress?", kk: "Прогресті тастайсыз ба?" }),
      message: pickLang(lang, { ru: "Все уровни, опыт и монеты начнутся заново.", en: "All levels, XP and coins will start over.", kk: "Барлық деңгей, XP және монеталар басынан басталады." }),
      buttons: [
        { label: pickLang(lang, { ru: "Отмена", en: "Cancel", kk: "Болдырмау" }), onPress: closeDialog },
        {
          label: pickLang(lang, { ru: "Сбросить", en: "Reset", kk: "Тастау" }),
          variant: "danger",
          onPress: () => {
            closeDialog();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            resetProgress();
          },
        },
      ],
    });

  const confirmDelete = () =>
    setDialog({
      title: pickLang(lang, { ru: "Удалить аккаунт?", en: "Delete account?", kk: "Аккаунтты жоясыз ба?" }),
      message: pickLang(lang, { ru: "Удалятся профиль, записи, прогресс и монеты. Восстановить их будет нельзя.", en: "Your profile, recordings, progress and coins will be deleted. This can't be undone.", kk: "Профиль, жазбалар, прогресс пен монеталар жойылады. Оларды қалпына келтіру мүмкін болмайды." }),
      buttons: [
        { label: pickLang(lang, { ru: "Отмена", en: "Cancel", kk: "Болдырмау" }), onPress: closeDialog },
        {
          label: pickLang(lang, { ru: "Удалить", en: "Delete", kk: "Жою" }),
          variant: "danger",
          onPress: async () => {
            closeDialog();
            await runDelete();
          },
        },
      ],
    });

  const runDelete = async (password?: string) => {
    const r = await deleteAccount(password);
    if (r === "password" || r === "wrongPassword") {
      setPwdError(
        r === "wrongPassword"
          ? pickLang(lang, { ru: "Неверный пароль. Попробуй ещё раз.", en: "Wrong password. Try again.", kk: "Құпиясөз қате. Қайталап көріңіз." })
          : null,
      );
      setPwdAsk(true);
      return;
    }
    setPwdAsk(false);
    if (r === "ok") {
      resetProgress();
      toWelcome();
      return;
    }
    if (r === "cancelled") return;
    const ok = { label: pickLang(lang, { ru: "Понятно", en: "Got it", kk: "Түсінікті" }), variant: "primary" as const, onPress: closeDialog };
    if (r === "relogin")
      setDialog({
        title: pickLang(lang, { ru: "Не получилось подтвердить", en: "Couldn't confirm", kk: "Растау мүмкін болмады" }),
        message: pickLang(lang, {
          ru: "Не удалось подтвердить, что это твой аккаунт. Проверь интернет и попробуй ещё раз.",
          en: "We couldn't confirm it's your account. Check your connection and try again.",
          kk: "Бұл сіздің аккаунтыңыз екенін растау мүмкін болмады. Интернетті тексеріп, қайталап көріңіз.",
        }),
        buttons: [ok],
      });
    else
      setDialog({
        title: pickLang(lang, { ru: "Не получилось", en: "Something went wrong", kk: "Сәтсіз аяқталды" }),
        message: pickLang(lang, {
          ru: "Аккаунт не удалён. Проверь интернет и попробуй ещё раз.",
          en: "The account wasn't deleted. Check your connection and try again.",
          kk: "Аккаунт жойылмады. Интернетті тексеріп, қайталап көріңіз.",
        }),
        buttons: [ok],
      });
  };

  const Chevron = () => <Ionicons name="chevron-forward" size={rs(17)} color={ink(0.5)} />;

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={{ paddingTop: topPad, paddingBottom: bottomPad + rs(24) }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={back} hitSlop={12} style={styles.backBtn} accessibilityLabel={pickLang(lang, { ru: "Назад", en: "Back", kk: "Артқа" })}>
            <Ionicons name="chevron-back" size={rs(24)} color={theme.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{pickLang(lang, { ru: "Аккаунт", en: "Account", kk: "Аккаунт" })}</Text>
        </View>

        {/* Avatar */}
        <Pressable onPress={changePhoto} style={styles.avatar} accessibilityLabel={pickLang(lang, { ru: "Изменить фото", en: "Change photo", kk: "Фотоны өзгерту" })}>
          {user?.photoURL ? (
            <Image source={{ uri: user.photoURL }} style={styles.avatarImg} />
          ) : (
            <Image source={MEMES.avatarDefault} style={styles.avatarImg} />
          )}
          {uploading ? (
            <View style={styles.avatarBusy}>
              <ActivityIndicator color="#FFFFFF" />
            </View>
          ) : null}
        </Pressable>
        <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
          {name}
        </Text>
        <Pressable onPress={changePhoto} hitSlop={8} style={{ alignSelf: "center" }}>
          <Text style={[styles.changePhoto, { color: theme.accentInk }]}>
            {pickLang(lang, { ru: "Изменить фото", en: "Change photo", kk: "Фотоны өзгерту" })}
          </Text>
        </Pressable>

        {/* ДАННЫЕ */}
        <Text style={[styles.sectionLabel, { color: ink(0.5) }]}>{pickLang(lang, { ru: "ДАННЫЕ", en: "DETAILS", kk: "ДЕРЕКТЕР" })}</Text>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: stroke }]}>
          <Pressable
            onPress={() => setNameOpen(true)}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.rowPressed }]}
          >
            <Text style={[styles.rowLabel, { color: theme.text }]}>{pickLang(lang, { ru: "Имя", en: "Name", kk: "Аты" })}</Text>
            <View style={styles.rowRight}>
              <Text style={[styles.rowValue, { color: ink(0.5) }]} numberOfLines={1}>
                {name}
              </Text>
              <Chevron />
            </View>
          </Pressable>
          <View style={[styles.divider, { backgroundColor: theme.divider }]} />
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { color: theme.text }]}>Email</Text>
            <Text style={[styles.rowValue, { color: ink(0.5) }]} numberOfLines={1}>
              {email}
            </Text>
          </View>
          <View style={[styles.divider, { backgroundColor: theme.divider }]} />
          {/* Age picks the content (speeches, questions, manners, grading) */}
          <Pressable
            onPress={() => router.push("/age" as any)}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.rowPressed }]}
          >
            <Text style={[styles.rowLabel, { color: theme.text }]}>{pickLang(lang, { ru: "Возраст", en: "Age", kk: "Жас" })}</Text>
            <View style={styles.rowRight}>
              <Text style={[styles.rowValue, { color: ink(0.5) }]} numberOfLines={1}>
                {ageSummary(user, lang)}
              </Text>
              <Chevron />
            </View>
          </Pressable>
          <View style={[styles.divider, { backgroundColor: theme.divider }]} />
          {/* how Oscar addresses the player (gendered Russian forms) */}
          <Pressable
            onPress={() => setShowGender(!showGender)}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.rowPressed }]}
          >
            <Text style={[styles.rowLabel, { color: theme.text }]}>{pickLang(lang, { ru: "Обращение", en: "Address me as", kk: "Жүгіну" })}</Text>
            <View style={styles.rowRight}>
              <Text style={[styles.rowValue, { color: ink(0.5) }]} numberOfLines={1}>
                {genderNow.label}
              </Text>
              <Ionicons name={showGender ? "chevron-down" : "chevron-forward"} size={rs(17)} color={ink(0.5)} />
            </View>
          </Pressable>
          {showGender
            ? GENDER_OPTS.map((g) => (
                <React.Fragment key={g.id}>
                  <View style={[styles.divider, { backgroundColor: theme.divider }]} />
                  <Pressable
                    onPress={() => {
                      setShowGender(false);
                      if (g.id !== user?.gender) setGender(g.id);
                    }}
                    style={({ pressed }) => [styles.row, { paddingLeft: rs(32) }, pressed && { backgroundColor: theme.rowPressed }]}
                  >
                    <Text style={[styles.rowLabel, { color: theme.text }]}>{g.label}</Text>
                    {genderNow.id === g.id ? <Ionicons name="checkmark" size={rs(18)} color={theme.text} /> : null}
                  </Pressable>
                </React.Fragment>
              ))
            : null}
        </View>

        {/* Sign out and the irreversible two, side by side on one plaque */}
        <View style={[styles.card, styles.dangerCard, { backgroundColor: theme.card, borderColor: stroke }]}>
          <Pressable
            onPress={confirmSignOut}
            style={({ pressed }) => [styles.dangerHalf, pressed && { backgroundColor: theme.rowPressed }]}
          >
            <Ionicons name="log-out-outline" size={rs(22)} color={theme.accentInk} />
            <Text style={[styles.dangerLabel, { color: theme.accentInk }]}>
              {pickLang(lang, { ru: "Выйти из аккаунта", en: "Sign out", kk: "Аккаунттан шығу" })}
            </Text>
          </Pressable>
          <View style={[styles.dangerDivider, { backgroundColor: theme.divider }]} />
          <Pressable
            onPress={confirmReset}
            style={({ pressed }) => [styles.dangerHalf, pressed && { backgroundColor: theme.rowPressed }]}
          >
            <Ionicons name="refresh" size={rs(22)} color={theme.text} style={{ transform: [{ scaleX: -1 }] }} />
            <Text style={[styles.dangerLabel, { color: theme.text }]}>
              {pickLang(lang, { ru: "Сбросить прогресс", en: "Reset progress", kk: "Прогресті тастау" })}
            </Text>
          </Pressable>
          <View style={[styles.dangerDivider, { backgroundColor: theme.divider }]} />
          <Pressable
            onPress={confirmDelete}
            style={({ pressed }) => [styles.dangerHalf, pressed && { backgroundColor: theme.rowPressed }]}
          >
            <Ionicons name="trash-outline" size={rs(22)} color="#FF6B5E" />
            <Text style={[styles.dangerLabel, { color: "#FF6B5E" }]}>
              {pickLang(lang, { ru: "Удалить аккаунт", en: "Delete account", kk: "Аккаунтты жою" })}
            </Text>
          </Pressable>
        </View>
        <Text style={[styles.deleteNote, { color: ink(0.5) }]}>
          {pickLang(lang, { ru: "Удалятся профиль, записи, прогресс и монеты. Восстановить их будет нельзя.", en: "Your profile, recordings, progress and coins will be deleted. This can't be undone.", kk: "Профиль, жазбалар, прогресс пен монеталар жойылады. Оларды қалпына келтіру мүмкін болмайды." })}
        </Text>
      </ScrollView>

      <AppDialog
        visible={!!dialog}
        title={dialog?.title ?? ""}
        message={dialog?.message}
        buttons={dialog?.buttons ?? []}
        onRequestClose={closeDialog}
      />
      <PasswordConfirmDialog
        visible={pwdAsk}
        error={pwdError}
        onCancel={() => setPwdAsk(false)}
        onConfirm={(p) => void runDelete(p)}
      />
      <NameEditDialog
        visible={nameOpen}
        initial={user?.name ?? ""}
        onCancel={() => setNameOpen(false)}
        onSave={async (n) => {
          setNameOpen(false);
          if (user && n.trim() && n.trim() !== user.name) await saveProfile(n.trim(), user.gender);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { height: 44, justifyContent: "center", alignItems: "center", marginTop: 0 },
  backBtn: { position: "absolute", left: 14, top: 6, width: 32, height: 32, justifyContent: "center" },
  headerTitle: { fontSize: 17, fontFamily: "Geologica_700Bold" },
  avatar: {
    marginTop: 14,
    alignSelf: "center",
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#FFD857",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImg: { width: 88, height: 88 },
  avatarInitial: { fontSize: 36, fontFamily: "Geologica_700Bold", color: "#262628" },
  avatarBusy: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    marginTop: 14,
    fontSize: 22,
    fontFamily: "Geologica_700Bold",
    letterSpacing: -0.11,
    textAlign: "center",
    paddingHorizontal: 24,
  },
  changePhoto: { marginTop: 5, fontSize: 14, fontFamily: "Geologica_600SemiBold", textAlign: "center" },
  sectionLabel: {
    marginTop: 33,
    marginLeft: 24,
    marginBottom: 10,
    fontSize: 11,
    fontFamily: "Geologica_600SemiBold",
    letterSpacing: 0.55,
  },
  card: { marginHorizontal: 20, borderRadius: 22, borderWidth: 2, overflow: "hidden" },
  row: {
    height: 55,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowRight: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1, marginLeft: 16 },
  rowLabel: { fontSize: 15, fontFamily: "Geologica_400Regular" },
  rowValue: { fontSize: 14, fontFamily: "Geologica_400Regular", flexShrink: 1 },
  divider: { height: 1, marginHorizontal: 16 },
  dangerCard: { marginTop: 40, flexDirection: "row" },
  dangerHalf: { flex: 1, minHeight: 92, paddingVertical: 14, paddingHorizontal: 10, alignItems: "center", justifyContent: "center", gap: 8 },
  dangerDivider: { width: 1, marginVertical: 16 },
  dangerLabel: { fontSize: 14, lineHeight: 18, textAlign: "center", fontFamily: "Geologica_600SemiBold" },
  deleteNote: {
    marginTop: 12,
    alignSelf: "center",
    maxWidth: 322,
    fontSize: 12,
    lineHeight: 16.8,
    fontFamily: "Geologica_400Regular",
    textAlign: "center",
  },
});
