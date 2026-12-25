import React, { useState } from "react";
import { Text } from "react-native";
import { useLang, pickLang } from "@/context/LangContext";
import StageGlassDialog, {
  DialogInput,
} from "@/components/showtime/StageGlassDialog";

/** Password re-check before an irreversible step (account deletion, email accounts). */
export default function PasswordConfirmDialog({
  visible,
  error,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  /** shown under the field after a wrong password */
  error?: string | null;
  onCancel: () => void;
  onConfirm: (password: string) => void;
}) {
  const { lang } = useLang();
  const [value, setValue] = useState("");
  // the field is emptied whenever the dialog closes, so it opens blank
  const cancel = () => {
    setValue("");
    onCancel();
  };
  const confirm = (v: string) => {
    setValue("");
    onConfirm(v);
  };

  return (
    <StageGlassDialog
      visible={visible}
      title={pickLang(lang, {
        ru: "Подтверди пароль",
        en: "Confirm your password",
        kk: "Құпиясөзді растаңыз",
      })}
      message={pickLang(lang, {
        ru: "Чтобы удалить аккаунт, введи пароль от него.",
        en: "Enter your password to delete the account.",
        kk: "Аккаунтты жою үшін оның құпиясөзін енгізіңіз.",
      })}
      onRequestClose={cancel}
      buttons={[
        {
          label: pickLang(lang, {
            ru: "Отмена",
            en: "Cancel",
            kk: "Болдырмау",
          }),
          onPress: cancel,
          variant: "secondary",
        },
        {
          label: pickLang(lang, { ru: "Удалить", en: "Delete", kk: "Жою" }),
          onPress: () => confirm(value),
          variant: "danger",
          disabled: !value,
        },
      ]}
    >
      <DialogInput
        value={value}
        onChangeText={setValue}
        autoFocus
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="password"
        placeholder={pickLang(lang, {
          ru: "Пароль",
          en: "Password",
          kk: "Құпиясөз",
        })}
        returnKeyType="done"
        onSubmitEditing={() => value && confirm(value)}
      />
      {error ? (
        <Text style={{ color: "#E5484D", marginTop: 8, fontSize: 13 }}>
          {error}
        </Text>
      ) : null}
    </StageGlassDialog>
  );
}
