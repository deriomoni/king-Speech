import React, { useEffect, useState } from "react";
import { useLang, pickLang } from "@/context/LangContext";
import StageGlassDialog, { DialogInput } from "@/components/showtime/StageGlassDialog";

/** Rename dialog — the app's one dialog card with a text field. */
export default function NameEditDialog({
  visible,
  initial,
  title,
  onCancel,
  onSave,
}: {
  visible: boolean;
  initial: string;
  title?: string;
  onCancel: () => void;
  onSave: (name: string) => void;
}) {
  const { lang } = useLang();
  const [value, setValue] = useState(initial);
  useEffect(() => {
    if (visible) setValue(initial);
  }, [visible, initial]);

  return (
    <StageGlassDialog
      visible={visible}
      title={title ?? pickLang(lang, { ru: "Имя", en: "Name", kk: "Аты" })}
      onRequestClose={onCancel}
      buttons={[
        { label: pickLang(lang, { ru: "Отмена", en: "Cancel", kk: "Болдырмау" }), onPress: onCancel, variant: "secondary" },
        { label: pickLang(lang, { ru: "Сохранить", en: "Save", kk: "Сақтау" }), onPress: () => onSave(value), variant: "primary", disabled: !value.trim() },
      ]}
    >
      <DialogInput
        value={value}
        onChangeText={setValue}
        autoFocus
        maxLength={40}
        placeholder={pickLang(lang, { ru: "Как тебя зовут?", en: "What's your name?", kk: "Атыңыз кім?" })}
        returnKeyType="done"
        onSubmitEditing={() => value.trim() && onSave(value)}
      />
    </StageGlassDialog>
  );
}
