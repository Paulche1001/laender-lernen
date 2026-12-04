import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { flagImages } from "../../assets/flagImages";
import type { Country } from "../../data/countries";
import { CARD_FIELD_LABELS, DEFAULT_CARD_LAYOUT, type CardField, type CardLayout } from "../../learning/cardLayout";
import { useAppTheme } from "../../theme/useAppTheme";

type Props = {
  country: Country;
  layout?: CardLayout;
  revealed: boolean;
  onReveal: () => void;
};

function CountryField({ country, field, question = false }: { country: Country; field: CardField; question?: boolean }) {
  const { colors } = useAppTheme();
  const value = field === "country" ? country.name
    : field === "capital" ? country.capital
      : country.languages.join(", ");

  return (
    <View style={styles.field}>
      <Text style={[styles.detailLabel, question && styles.questionLabel, { color: colors.textMuted }]}>
        {CARD_FIELD_LABELS[field]}
      </Text>
      {field === "flag" ? (
        <View style={[styles.flagContainer, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
          <Image
            source={flagImages[country.flag]}
            accessibilityLabel={CARD_FIELD_LABELS.flag}
            resizeMode="contain"
            style={styles.flag}
          />
        </View>
      ) : (
        <Text style={[question ? styles.countryName : styles.detailValue, { color: colors.text }]}>
          {value}
        </Text>
      )}
    </View>
  );
}

export function FlashCard({ country, layout = DEFAULT_CARD_LAYOUT, revealed, onReveal }: Props) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.flashcard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <ScrollView style={styles.scrollArea} contentContainerStyle={styles.content} showsVerticalScrollIndicator>
        <View style={styles.side} accessibilityLabel="Vorderseite">
          {layout.front.map((field) => <CountryField key={field} country={country} field={field} question />)}
        </View>
        {revealed ? (
          <View style={[styles.answer, { borderTopColor: colors.border }]} accessibilityLabel="Rückseite">
            <Text style={[styles.sideTitle, { color: colors.textMuted }]}>Rückseite</Text>
            {layout.back.map((field) => <CountryField key={field} country={country} field={field} />)}
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [styles.revealButton, { backgroundColor: pressed ? colors.primaryPressed : colors.primary }]}
            onPress={onReveal}
          >
            <Text style={styles.revealButtonText}>Antwort anzeigen</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flashcard: {
    flex: 1,
    minHeight: 0,
    width: "100%",
    borderWidth: 1,
    borderRadius: 24,
    overflow: "hidden",
  },

  scrollArea: {
    flex: 1,
    width: "100%",
  },

  content: {
    flexGrow: 1,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
    gap: 22,
  },

  countryName: {
    width: "100%",
    fontSize: 34,
    fontWeight: "800",
    textAlign: "center",
  },

  answer: {
    width: "100%",
    alignItems: "center",
    gap: 24,
    borderTopWidth: 1,
    paddingTop: 22,
  },

  side: {
    width: "100%",
    gap: 22,
  },

  field: {
    width: "100%",
    alignItems: "center",
    gap: 6,
  },

  sideTitle: {
    fontSize: 13,
    fontWeight: "600",
  },

  questionLabel: {
    textAlign: "center",
  },

  flagContainer: {
    flexShrink: 0,
    width: "100%",
    maxWidth: 280,
    height: 170,
    borderWidth: 1,
    borderRadius: 18,
    padding: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  flag: {
    width: "100%",
    height: "100%",
  },

  detailLabel: {
    width: "100%",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 3,
  },

  detailValue: {
    width: "100%",
    fontSize: 18,
    fontWeight: "600",
  },

  revealButton: {
    width: "100%",
    minHeight: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },

  revealButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
