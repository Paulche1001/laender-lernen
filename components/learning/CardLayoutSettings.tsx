import { Pressable, StyleSheet, Text, View } from "react-native";

import {
  CARD_FIELDS,
  CARD_FIELD_LABELS,
  getCardFieldSide,
  moveCardField,
  type CardFieldSide,
  type CardLayout,
} from "../../learning/cardLayout";
import { useAppTheme } from "../../theme/useAppTheme";

type Props = {
  layout: CardLayout;
  onChange: (layout: CardLayout) => void;
  disabled?: boolean;
  saving?: boolean;
};

const choices: { side: CardFieldSide; label: string; accessibleLabel: string }[] = [
  { side: "front", label: "Vorne", accessibleLabel: "Vorderseite" },
  { side: "back", label: "Hinten", accessibleLabel: "Rückseite" },
  { side: "hidden", label: "Aus", accessibleLabel: "Ausblenden" },
];

export function CardLayoutSettings({ layout, onChange, disabled = false, saving = false }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.title, { color: colors.text }]}>Vorder- und Rückseite</Text>
      <Text style={[styles.helper, { color: colors.textMuted }]}>
        Wähle, welche Angaben du zuerst siehst und welche erst beim Aufdecken
        erscheinen. Du kannst mehrere Felder je Seite wählen oder Felder ausblenden.
      </Text>
      {CARD_FIELDS.map((field) => (
        <View key={field} style={styles.field}>
          <Text style={[styles.label, { color: colors.text }]}>{CARD_FIELD_LABELS[field]}</Text>
          <View
            style={styles.choices}
            accessibilityRole="radiogroup"
            accessibilityLabel={`${CARD_FIELD_LABELS[field]}: Kartenseite`}
          >
            {choices.map(({ side, label, accessibleLabel }) => {
              const selected = getCardFieldSide(layout, field) === side;
              const next = moveCardField(layout, field, side);
              const unavailable = disabled || next === null;
              return (
                <Pressable
                  key={side}
                  accessibilityRole="radio"
                  accessibilityLabel={`${CARD_FIELD_LABELS[field]}: ${accessibleLabel}`}
                  aria-checked={selected}
                  accessibilityState={{ checked: selected, disabled: unavailable }}
                  disabled={unavailable}
                  onPress={() => {
                    if (next && !selected) onChange(next);
                  }}
                  style={({ pressed }) => [
                    styles.choice,
                    {
                      borderColor: selected ? colors.primary : colors.border,
                      backgroundColor: selected ? colors.primary : pressed ? colors.surfaceMuted : colors.surface,
                      opacity: unavailable && !selected ? 0.45 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.choiceText, { color: selected ? "#FFFFFF" : colors.text }]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
      <Text style={[styles.helper, { color: colors.textMuted }]}>
        Mindestens ein Feld pro Seite. Dein Lernfortschritt bleibt erhalten.
      </Text>
      {saving && <Text style={[styles.helper, { color: colors.textMuted }]}>Auswahl wird gespeichert…</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 20, padding: 20, gap: 16 },
  title: { fontSize: 18, fontWeight: "700" },
  helper: { fontSize: 14, lineHeight: 20 },
  field: { gap: 8 },
  label: { fontSize: 16, fontWeight: "600" },
  choices: { width: "100%", flexDirection: "row", gap: 8 },
  choice: {
    flex: 1, minWidth: 0, minHeight: 44, borderWidth: 1,
    borderRadius: 12, padding: 8, alignItems: "center", justifyContent: "center",
  },
  choiceText: { fontSize: 14, fontWeight: "600", textAlign: "center" },
});
