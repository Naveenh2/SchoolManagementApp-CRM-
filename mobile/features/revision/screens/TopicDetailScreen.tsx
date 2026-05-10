import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialIcons } from '@expo/vector-icons';
import RenderHTML from 'react-native-render-html';
import type { RootStackParamList } from '@navigation/types';
import { fontFamily } from '@core/theme/fonts';
import { downloadRevisionPdf } from '@features/revision/api/revision.api';
import { useThemeColors } from '@core/hooks/useThemeColors';
type TopicDetailScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'TopicDetail'>;
type TopicDetailRouteParams = RootStackParamList['TopicDetail'];

// TipTap/ProseMirror node structure
interface TipTapNode {
  type?: string;
  text?: string;
  content?: TipTapNode[];
}

export default function TopicDetailScreen() {
  const route = useRoute();
  const navigation = useNavigation<TopicDetailScreenNavigationProp>();
  const params = route.params as TopicDetailRouteParams;
  const { title = '', html, topicIds = [] } = params ?? {};
  const [isDownloading, setIsDownloading] = useState(false);
  const { width } = useWindowDimensions();
  const themeColors = useThemeColors();

  // Helper to extract text from TipTap / ProseMirror JSON structure
  const extractTextFromJson = (node: unknown): string => {
    if (!node) return '';
    if (typeof node === 'string') return node;

    let text = '';
    const n = node as TipTapNode;

    // If it's a text node, return its text
    if (n.type === 'text') {
      return n.text || '';
    }

    // If it has content, recurse through it
    if (Array.isArray(n.content)) {
      text += n.content.map(extractTextFromJson).join('');
    }

    // Add newlines for paragraphs/blocks
    if (n.type === 'paragraph' || n.type === 'heading') {
      text += '\n';
    }

    return text;
  };

  // Helper to safely handle and unescape content
  const processHtml = (input: unknown): string => {
    if (!input) return '';

    // Handle TipTap JSON structure directly
    const node = input as TipTapNode;
    if (typeof input === 'object' && (node.type === 'doc' || node.content)) {
      return extractTextFromJson(input).trim();
    }

    let processed = '';
    if (Array.isArray(input)) {
      processed = input.map(item => {
        if (typeof item === 'object') return extractTextFromJson(item);
        return String(item);
      }).join('\n');
    } else if (typeof input === 'string') {
      processed = input;
      // If it looks like a JSON string, try to parse it
      if (processed.trim().startsWith('[') || processed.trim().startsWith('{')) {
        try {
          const parsed = JSON.parse(processed);
          return processHtml(parsed);
        } catch (_e) {
          // Not valid JSON, continue
        }
      }
    } else {
      processed = String(input);
    }

    // Basic HTML unescaping for common entities
    return processed
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .trim();
  };

  const fullContent = processHtml(html);

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      await downloadRevisionPdf({ topicIds });
    } catch (err) {
      Alert.alert('Error', 'Failed to download PDF');
      console.error('Download error:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: themeColors.background }]}>
      <View style={[styles.header, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color={themeColors.textSecondary} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: themeColors.text }]} numberOfLines={1}>{title}</Text>
        <TouchableOpacity
          onPress={handleDownload}
          disabled={isDownloading}
          style={styles.downloadButton}
        >
          {isDownloading ? (
            <ActivityIndicator color="#8b3dff" size="small" />
          ) : (
            <MaterialIcons name="file-download" size={24} color="#8b3dff" />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={[styles.contentCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
          {fullContent ? (
            <RenderHTML
              contentWidth={width - 80}
              source={{ html: fullContent }}
              baseStyle={{ color: themeColors.text, fontFamily: fontFamily.nunitoRegular, fontSize: 16 }}
              tagsStyles={{
                mark: {
                  backgroundColor: themeColors.success + '40',
                  color: themeColors.text,
                  fontFamily: fontFamily.nunitoBold,
                },
                body: {
                  fontFamily: fontFamily.nunitoRegular,
                  fontSize: 16,
                  lineHeight: 24,
                  color: themeColors.text,
                },
                p: {
                  marginBottom: 12,
                  fontFamily: fontFamily.nunitoRegular,
                  color: themeColors.text,
                },
                h1: { fontFamily: fontFamily.nunitoBold, marginBottom: 16, color: themeColors.text },
                h2: { fontFamily: fontFamily.nunitoBold, marginBottom: 12, color: themeColors.text },
                h3: { fontFamily: fontFamily.nunitoBold, marginBottom: 10, color: themeColors.text },
                li: { fontFamily: fontFamily.nunitoRegular, marginBottom: 8, color: themeColors.text },
                span: { color: themeColors.text },
                strong: { color: themeColors.text },
              }}
            />
          ) : (
            <Text style={[styles.contentText, { color: themeColors.text }]}>
              No content available
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
  },
  title: {
    flex: 1,
    fontFamily: fontFamily.nunitoBold,
    fontSize: 18,
    color: '#1F2937',
    marginLeft: 8,
  },
  downloadButton: {
    padding: 8,
    marginLeft: 8,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  contentCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: '#EDE9FE',
    shadowColor: '#8b3dff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  contentText: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 16,
    lineHeight: 24,
    color: '#1F2937',
  },
});
