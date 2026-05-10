import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import RenderHTML from 'react-native-render-html';

import type { RootStackParamList } from '@navigation/types';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';

type PracticeReviewRoute = RouteProp<RootStackParamList, 'PracticeReview'>;
type PracticeReviewNav = NativeStackNavigationProp<RootStackParamList, 'PracticeReview'>;

/** TipTap / ProseMirror JSON → plain text (same idea as TopicDetailScreen) */
function extractTextFromJson(node: unknown): string {
  if (!node) return '';
  if (typeof node === 'string') return node;

  const n = node as { type?: string; text?: string; content?: unknown[] };
  let text = '';

  if (n.type === 'text') {
    return n.text || '';
  }

  if (Array.isArray(n.content)) {
    text += n.content.map(extractTextFromJson).join('');
  }

  if (n.type === 'paragraph' || n.type === 'heading') {
    text += '\n';
  }

  return text;
}

function processContentToHtmlString(input: unknown): string {
  if (input == null) return '';

  if (typeof input === 'object' && input !== null) {
    const doc = input as { type?: string; content?: unknown };
    if (doc.type === 'doc' || Array.isArray(doc.content)) {
      const plain = extractTextFromJson(input).trim();
      if (!plain) return '<p></p>';
      return `<p>${escapeForHtml(plain)}</p>`;
    }
  }

  if (typeof input === 'string') {
    const s = input.trim();
    if (s.startsWith('{') || s.startsWith('[')) {
      try {
        const parsed = JSON.parse(s) as unknown;
        return processContentToHtmlString(parsed);
      } catch {
        // not JSON
      }
    }
    if (/<[a-z][\s\S]*>/i.test(s)) {
      return s;
    }
    return s ? `<p>${escapeForHtml(s)}</p>` : '<p></p>';
  }

  return `<p>${escapeForHtml(String(input))}</p>`;
}

function escapeForHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function ReviewBodyContent({
  content,
  width,
  variant,
  textColor,
}: {
  content: unknown;
  width: number;
  variant: 'question' | 'explanation';
  textColor: string;
}) {
  const html = processContentToHtmlString(content);
  const isQuestion = variant === 'question';

  return (
    <RenderHTML
      contentWidth={width}
      source={{ html }}
      baseStyle={{
        color: isQuestion ? '#FFFFFF' : textColor,
        fontFamily: fontFamily.nunitoBold,
        fontSize: isQuestion ? 18 : 13,
        lineHeight: isQuestion ? 24 : 19,
      }}
      tagsStyles={{
        p: {
          marginBottom: 8,
          color: isQuestion ? '#FFFFFF' : textColor,
          fontFamily: isQuestion ? fontFamily.nunitoBold : fontFamily.nunitoRegular,
        },
        body: {
          color: isQuestion ? '#FFFFFF' : textColor,
        },
        strong: { color: isQuestion ? '#FFFFFF' : textColor, fontFamily: fontFamily.nunitoBold },
        em: { fontStyle: 'italic', color: isQuestion ? '#FFFFFF' : textColor },
        li: { color: isQuestion ? '#FFFFFF' : textColor, marginBottom: 4 },
        ul: { marginBottom: 8 },
        ol: { marginBottom: 8 },
      }}
    />
  );
}

export default function PracticeReviewScreen() {
  const route = useRoute<PracticeReviewRoute>();
  const navigation = useNavigation<PracticeReviewNav>();
  const themeColors = useThemeColors();
  const styles = createStyles(themeColors);
  const { reviewItems: rawItems } = route.params ?? {};
  const reviewItems = Array.isArray(rawItems) ? rawItems : [];
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const { width } = useWindowDimensions();
  /** Scroll padding + card + inner padding — keeps HTML from overflowing */
  const htmlContentWidth = Math.max(200, width - 72);

  if (reviewItems.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.emptyWrap}>
          <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
            <MaterialIcons name="arrow-back" size={18} color={themeColors.text} />
            <Text style={styles.backBtnText}>Back</Text>
          </Pressable>
          <Text style={styles.title}>Review Answers</Text>
          <Text style={styles.emptySubtitle}>No questions to review.</Text>
          <Text style={styles.emptyHint}>Go back to practice setup or complete a session with review items.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
            <MaterialIcons name="arrow-back" size={18} color={themeColors.text} />
            <Text style={styles.backBtnText}>Back</Text>
          </Pressable>
          <Text style={styles.title}>Review Answers</Text>
          <Text style={styles.subtitle}>
            {reviewItems.length} question{reviewItems.length === 1 ? '' : 's'}
          </Text>
        </View>

        {reviewItems.map((item, index) => {
          const open = Boolean(expanded[item.questionId]);
          const options = item.options ?? [];
          return (
            <View key={item.questionId} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.qType}>
                  {item.type} · Question {index + 1}
                </Text>
                <View style={[styles.badge, item.isCorrect ? styles.badgeCorrect : styles.badgeWrong]}>
                  <Text style={[styles.badgeText, item.isCorrect ? styles.badgeTextCorrect : styles.badgeTextWrong]}>
                    {item.isCorrect ? 'Correct Answer!' : 'Wrong Answer!'}
                  </Text>
                </View>
              </View>

              <View style={styles.questionBox}>
                <ReviewBodyContent
                  content={item.questionText}
                  width={htmlContentWidth}
                  variant="question"
                  textColor={themeColors.text}
                />
                <Text style={styles.questionHint}>Select one answer</Text>
              </View>

              {options.map((opt, optIndex) => {
                const isSelected = item.selectedIds.includes(opt.id);
                const selectedWrong = isSelected && !opt.isCorrect;
                const selectedCorrect = opt.isCorrect;
                const highlighted = selectedWrong || selectedCorrect;
                const optLabel =
                  typeof opt.text === 'string'
                    ? opt.text
                    : opt.text != null && typeof opt.text === 'object'
                      ? extractTextFromJson(opt.text).trim()
                      : String(opt.text ?? '');
                return (
                  <View
                    key={opt.id}
                    style={[
                      styles.optionBtn,
                      selectedWrong && styles.optionWrong,
                      selectedCorrect && styles.optionCorrect,
                    ]}
                  >
                    <Text style={[styles.optionLetter, highlighted && styles.optionLetterOn]}>
                      {String.fromCharCode(65 + optIndex)}.
                    </Text>
                    <Text style={[styles.optionText, highlighted && styles.optionTextOn]}>{optLabel}</Text>
                  </View>
                );
              })}

              <Pressable
                style={styles.explainBtn}
                onPress={() => setExpanded((prev) => ({ ...prev, [item.questionId]: !open }))}
              >
                <Text style={styles.explainBtnText}>{open ? 'Hide Explanation' : 'View Explanation'}</Text>
              </Pressable>

              {open ? (
                <View style={styles.explainBox}>
                  <Text style={styles.explainTitle}>Explanation</Text>
                  <ReviewBodyContent
                    content={item.explanationText ?? 'No explanation available for this question.'}
                    width={htmlContentWidth}
                    variant="explanation"
                    textColor={themeColors.text}
                  />
                </View>
              ) : null}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (themeColors: ReturnType<typeof useThemeColors>) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: themeColors.background },
  scroll: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 24, gap: 12 },
  header: { marginBottom: 6, gap: 4 },
  emptyWrap: { paddingHorizontal: 16, paddingTop: 10, gap: 8 },
  emptySubtitle: {
    fontSize: 15,
    color: themeColors.textSecondary,
    fontFamily: fontFamily.nunitoSemiBold,
    marginTop: 4,
  },
  emptyHint: {
    fontSize: 13,
    color: themeColors.textMuted,
    fontFamily: fontFamily.nunitoRegular,
    lineHeight: 20,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  backBtnText: { color: themeColors.text, fontFamily: fontFamily.nunitoBold, fontSize: 14 },
  title: { fontSize: 24, color: themeColors.text, fontFamily: fontFamily.nunitoExtraBold },
  subtitle: { fontSize: 13, color: themeColors.textSecondary, fontFamily: fontFamily.nunitoSemiBold },
  card: {
    backgroundColor: themeColors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: themeColors.border,
    padding: 12,
    gap: 10,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  qType: { color: '#6366F1', fontFamily: fontFamily.nunitoBold, fontSize: 12 },
  badge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#F3F4F6' },
  badgeText: { fontFamily: fontFamily.nunitoBold, fontSize: 12 },
  badgeCorrect: { backgroundColor: '#ECFDF5' },
  badgeWrong: { backgroundColor: '#FEF2F2' },
  badgeTextCorrect: { color: '#16A34A' },
  badgeTextWrong: { color: '#DC2626' },
  questionBox: {
    backgroundColor: '#09A63E',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 2,
  },
  questionHint: { fontSize: 12, color: '#D1FAE5', fontFamily: fontFamily.nunitoSemiBold },
  optionBtn: {
    borderWidth: 2,
    borderColor: themeColors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
    backgroundColor: themeColors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  optionCorrect: { borderColor: '#16A34A', backgroundColor: '#16A34A' },
  optionWrong: { borderColor: '#DC2626', backgroundColor: '#DC2626' },
  optionLetter: { color: themeColors.text, fontFamily: fontFamily.nunitoBold, fontSize: 14 },
  optionLetterOn: { color: '#FFFFFF' },
  optionText: { color: themeColors.text, fontFamily: fontFamily.nunitoBold, fontSize: 14, flex: 1 },
  optionTextOn: { color: '#FFFFFF' },
  explainBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#16A34A',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  explainBtnText: { color: '#FFFFFF', fontFamily: fontFamily.nunitoBold, fontSize: 13 },
  explainBox: { borderRadius: 10, borderWidth: 1, borderColor: themeColors.border, padding: 10, backgroundColor: themeColors.input, gap: 3 },
  explainTitle: { color: themeColors.text, fontFamily: fontFamily.nunitoBold, fontSize: 12 },
});
