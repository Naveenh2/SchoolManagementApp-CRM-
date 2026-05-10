import React from "react";
import { useWindowDimensions, ScrollView, StyleSheet } from "react-native";
import RenderHTML from "react-native-render-html";

type ContentViewerProps = {
  html: string;
  containerStyle?: Record<string, unknown>;
};

export default function ContentViewer({ html, containerStyle }: ContentViewerProps) {
  const { width } = useWindowDimensions();

  return (
    <ScrollView
      style={[styles.container, containerStyle]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <RenderHTML
        contentWidth={width}
        source={{ html }}
        tagsStyles={{
          h1: { fontSize: 24, marginBottom: 16, color: '#111827', fontFamily: 'Nunito_700Bold' },
          h2: { fontSize: 20, marginBottom: 12, color: '#1f2937', fontFamily: 'Nunito_700Bold' },
          h3: { fontSize: 18, marginBottom: 12, color: '#374151', fontFamily: 'Nunito_600SemiBold' },
          p: { fontSize: 16, marginBottom: 12, lineHeight: 16 * 1.6, color: '#4b5563', fontFamily: 'Nunito_400Regular' },
          li: { fontSize: 16, marginBottom: 8, lineHeight: 16 * 1.6, color: '#4b5563', fontFamily: 'Nunito_400Regular' },
          ul: { marginBottom: 12, paddingLeft: 20 },
          ol: { marginBottom: 12, paddingLeft: 20 },
          table: { marginBottom: 16 },
          strong: { color: '#111827', fontFamily: 'Nunito_700Bold' },
          em: { fontStyle: 'italic', fontFamily: 'Nunito_400Regular' },
        }}
        systemFonts={['Nunito_400Regular', 'Nunito_600SemiBold', 'Nunito_700Bold']}
        ignoredStyles={['color', 'fontSize']}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
});
