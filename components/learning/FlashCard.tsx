import { useEffect, useRef } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { flagImages } from "../../assets/flagImages";
import type { Country } from "../../data/countries";
import {
  CARD_FIELD_LABELS,
  DEFAULT_CARD_LAYOUT,
  type CardField,
  type CardLayout,
} from "../../learning/cardLayout";
import { useAppTheme } from "../../theme/useAppTheme";

type Props = {
  country: Country;
  layout?: CardLayout;
  revealed: boolean;
  onReveal: () => void;
};

function flagFirst(fields: CardField[]): CardField[] {
  return fields.includes("flag")
    ? ["flag", ...fields.filter((field) => field !== "flag")]
    : fields;
}

function CountryField({
  country,
  field,
  question = false,
}: {
  country: Country;
  field: CardField;
  question?: boolean;
}) {
  const { colors } = useAppTheme();
  const value =
    field === "country"
      ? country.name
      : field === "capital"
        ? country.capital
        : country.languages.join(", ");

  return (
    <View style={styles.field}>
      {field !== "flag" && !(question && field === "country") && (
        <Text
          style={[
            styles.detailLabel,
            question && styles.questionLabel,
            { color: colors.textMuted },
          ]}
        >
          {CARD_FIELD_LABELS[field]}
        </Text>
      )}
      {field === "flag" ? (
        <Image
          source={flagImages[country.flag]}
          accessibilityLabel={CARD_FIELD_LABELS.flag}
          resizeMode="contain"
          style={styles.flag}
        />
      ) : (
        <Text
          style={[
            question ? styles.countryName : styles.detailValue,
            { color: colors.text },
          ]}
        >
          {value}
        </Text>
      )}
    </View>
  );
}

export function FlashCard({
  country,
  layout = DEFAULT_CARD_LAYOUT,
  revealed,
  onReveal,
}: Props) {
  const { colors } = useAppTheme();
  const scrollRef = useRef<ScrollView>(null);
  const viewportHeight = useRef(0);
  const contentHeight = useRef(0);
  const answerY = useRef<number | null>(null);
  const scrollPending = useRef(false);
  const scrollFrame = useRef<number | null>(null);

  useEffect(() => () => {
    if (scrollFrame.current !== null) cancelAnimationFrame(scrollFrame.current);
  }, []);

  function scrollToAnswerAfterLayout() {
    if (!scrollPending.current) return;
    if (scrollFrame.current !== null) cancelAnimationFrame(scrollFrame.current);

    scrollFrame.current = requestAnimationFrame(() => {
      scrollFrame.current = null;
      if (answerY.current === null || viewportHeight.current <= 0) return;

      // Wait for the answer and rating controls to finish laying out. Only
      // scroll once per reveal, so subsequent manual scrolling stays intact.
      const maxScroll = Math.max(0, contentHeight.current - viewportHeight.current);
      if (maxScroll > 0) {
        scrollRef.current?.scrollTo({
          y: Math.min(maxScroll, Math.max(0, answerY.current - 24)),
          animated: true,
        });
      }
      scrollPending.current = false;
    });
  }

  return (
    <View
      style={[
        styles.flashcard,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <ScrollView
        ref={scrollRef}
        style={styles.scrollArea}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator
        onLayout={({ nativeEvent }) => {
          viewportHeight.current = nativeEvent.layout.height;
          scrollToAnswerAfterLayout();
        }}
        onContentSizeChange={(_, height) => {
          contentHeight.current = height;
          scrollToAnswerAfterLayout();
        }}
      >
        <View style={styles.side} accessibilityLabel="Vorderseite">
          {flagFirst(layout.front).map((field) => (
            <CountryField
              key={field}
              country={country}
              field={field}
              question
            />
          ))}
        </View>
        {revealed ? (
          <View
            style={[styles.answer, { borderTopColor: colors.border }]}
            accessibilityLabel="Rückseite"
            onLayout={({ nativeEvent }) => {
              answerY.current = nativeEvent.layout.y;
              scrollToAnswerAfterLayout();
            }}
          >
            {flagFirst(layout.back).map((field) => (
              <CountryField key={field} country={country} field={field} />
            ))}
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.revealButton,
              {
                backgroundColor: pressed
                  ? colors.primaryPressed
                  : colors.primary,
              },
            ]}
            onPress={() => {
              scrollPending.current = true;
              answerY.current = null;
              onReveal();
            }}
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

  flag: {
    flexShrink: 0,
    width: "100%",
    maxWidth: 280,
    height: 170,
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
