import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, AppState, type AppStateStatus, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useThemeColors } from '@core/hooks/useThemeColors';
import { fontFamily } from '@core/theme/fonts';
import type { PracticeReviewItem, RootStackParamList } from '@navigation/types';
import { PracticeScopeMultiSelect, type ScopeOption } from '@shared/components/PracticeScopeMultiSelect';
import { PracticePopupShell } from '../components';
import {
  fetchCompletedBooksAndTopics,
  fetchPracticeQuestions,
  submitPracticeSession,
  type MobilePracticeQuestion,
  type MobileQuestionType,
  type PracticeBook,
  type PracticeTopic,
} from '../api/practice.api';

type SessionMode = 'PRACTICE' | 'EXAM';
type TimerMode = 'none' | 'per_question' | 'total_session';

type AnswerState = {
  selectedIds: string[];
  submitted: boolean;
  isCorrect: boolean;
};

const FORMAT_LIST: { id: MobileQuestionType; label: string; icon: keyof typeof MaterialIcons.glyphMap }[] = [
  { id: 'MCQ', label: 'Multiple Choice', icon: 'checklist' },
  { id: 'MSQ', label: 'Multiple Select', icon: 'layers' },
  { id: 'TRUE_FALSE', label: 'True / False', icon: 'description' },
];

const TIMER_PRESETS = {
  per_question: [30, 45, 60],
  total_session: [300, 600, 900, 1200],
};

function jsonToText(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(jsonToText).filter(Boolean).join(' ');
  if (typeof value === 'object') {
    const node = value as { text?: unknown; content?: unknown };
    const text = typeof node.text === 'string' ? node.text : '';
    const content = jsonToText(node.content);
    return `${text} ${content}`.trim();
  }
  return String(value);
}

function evaluateAnswer(question: MobilePracticeQuestion, selectedIds: string[]): boolean {
  const correctIds = question.options.filter((o) => o.isCorrect).map((o) => o.id);
  if (question.type === 'MSQ') {
    if (selectedIds.length !== correctIds.length) return false;
    return selectedIds.every((id) => correctIds.includes(id));
  }
  return selectedIds.length === 1 && correctIds[0] === selectedIds[0];
}

export default function PracticeScreen() {
  const themeColors = useThemeColors();
  const styles = useMemo(() => createStyles(themeColors), [themeColors]);
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const popupCardDynamicStyle = useMemo(
    () => ({ width: Math.min(screenWidth * 0.9, 420), minHeight: Math.max(220, screenHeight * 0.34) }),
    [screenHeight, screenWidth]
  );
  const blurTint: 'dark' | 'light' = themeColors.text === '#FFFFFF' ? 'dark' : 'light';
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [books, setBooks] = useState<PracticeBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sessionMode, setSessionMode] = useState<SessionMode>('PRACTICE');
  const [selectedBookIds, setSelectedBookIds] = useState<number[]>([]);
  const [selectedChapterIds, setSelectedChapterIds] = useState<number[]>([]);
  const [selectedTopicIds, setSelectedTopicIds] = useState<number[]>([]);
  const [selectedQuestionTypes, setSelectedQuestionTypes] = useState<MobileQuestionType[]>(['MCQ']);
  const [timerMode, setTimerMode] = useState<TimerMode>('none');
  const [timerValue, setTimerValue] = useState(0);
  const [customTimerInput, setCustomTimerInput] = useState('');
  const [questionCount, setQuestionCount] = useState(5);

  const [showQuiz, setShowQuiz] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<MobilePracticeQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [saveLoading, setSaveLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [feedbackPopup, setFeedbackPopup] = useState<{ visible: boolean; isCorrect: boolean; text: string }>({
    visible: false,
    isCorrect: true,
    text: '',
  });
  const [quitConfirmVisible, setQuitConfirmVisible] = useState(false);
  const [appState, setAppState] = useState<AppStateStatus>(AppState.currentState);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { books: next } = await fetchCompletedBooksAndTopics();
      setBooks(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load practice data');
      setBooks([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const bookOptions = useMemo<ScopeOption[]>(() => books.map((b) => ({ id: b.id, label: b.title })), [books]);
  const chapterOptions = useMemo<ScopeOption[]>(() => {
    const selectedBooks = books.filter((b) => selectedBookIds.includes(b.id));
    return selectedBooks.flatMap((b) => b.chapters.map((c) => ({ id: c.id, label: c.title, meta: b.title })));
  }, [books, selectedBookIds]);
  const topicOptions = useMemo<ScopeOption[]>(() => {
    const selectedBooks = books.filter((b) => selectedBookIds.includes(b.id));
    const allChapters = selectedBooks.flatMap((b) => b.chapters);
    const relevantChapters = selectedChapterIds.length > 0 ? allChapters.filter((c) => selectedChapterIds.includes(c.id)) : allChapters;
    return relevantChapters.flatMap((c) => c.topics.map((t) => ({ id: t.id, label: t.title, meta: `${t._count.questions}q` })));
  }, [books, selectedBookIds, selectedChapterIds]);

  const handleBookChange = useCallback((ids: number[]) => {
    setSelectedBookIds(ids);
    const validChapterIds = books.filter((b) => ids.includes(b.id)).flatMap((b) => b.chapters.map((c) => c.id));
    setSelectedChapterIds((prev) => prev.filter((id) => validChapterIds.includes(id)));
    const validTopicIds = books.filter((b) => ids.includes(b.id)).flatMap((b) => b.chapters.flatMap((c) => c.topics.map((t) => t.id)));
    setSelectedTopicIds((prev) => prev.filter((id) => validTopicIds.includes(id)));
  }, [books]);

  const handleChapterChange = useCallback((ids: number[]) => {
    setSelectedChapterIds(ids);
    const selectedBooks = books.filter((b) => selectedBookIds.includes(b.id));
    const allChapters = selectedBooks.flatMap((b) => b.chapters);
    const relevantChapters = ids.length > 0 ? allChapters.filter((c) => ids.includes(c.id)) : allChapters;
    const validTopicIds = relevantChapters.flatMap((c) => c.topics.map((t) => t.id));
    setSelectedTopicIds((prev) => prev.filter((id) => validTopicIds.includes(id)));
  }, [books, selectedBookIds]);

  const finalTopicIds = useMemo(() => (selectedTopicIds.length > 0 ? selectedTopicIds : topicOptions.map((t) => t.id)), [selectedTopicIds, topicOptions]);
  const allTopicsMap = useMemo(() => {
    const map = new Map<number, PracticeTopic>();
    books.forEach((b) => b.chapters.forEach((c) => c.topics.forEach((t) => map.set(t.id, t))));
    return map;
  }, [books]);

  const maxQuestions = useMemo(() => {
    return finalTopicIds.reduce((sum, id) => {
      const topic = allTopicsMap.get(id);
      if (!topic) return sum;
      return sum + selectedQuestionTypes.reduce((acc, type) => acc + (topic.questionCounts?.[type] ?? 0), 0);
    }, 0);
  }, [finalTopicIds, allTopicsMap, selectedQuestionTypes]);

  useEffect(() => {
    setQuestionCount((prev) => {
      if (maxQuestions === 0) return 0;
      if (prev > maxQuestions) return maxQuestions;
      if (prev < 1) return Math.min(5, maxQuestions);
      return prev;
    });
  }, [maxQuestions]);

  useEffect(() => {
    if (!showQuiz) return;
    if (timerMode === 'none' || !timeLeft) return;
    const id = setInterval(() => {
      setTimeLeft((prev) => {
        if (!prev) return prev;
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [showQuiz, timerMode, timeLeft]);

  const hasScope = finalTopicIds.length > 0;
  const timerSelectionRequired = timerMode !== 'none' && timerValue <= 0;
  const canStart = sessionMode === 'PRACTICE' && hasScope && questionCount > 0 && maxQuestions > 0 && !timerSelectionRequired;
  const currentQuestion = questions[currentIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const customTimerUnit = timerMode === 'total_session' ? 'min' : 'sec';

  const resetQuizState = useCallback(() => {
    setShowQuiz(false);
    setQuizLoading(false);
    setQuizError(null);
    setQuestions([]);
    setCurrentIndex(0);
    setAnswers({});
    setSaveLoading(false);
    setTimeLeft(null);
    setFeedbackPopup({ visible: false, isCorrect: true, text: '' });
    setQuitConfirmVisible(false);
  }, []);

  const finalizeAndSave = useCallback(async () => {
    if (questions.length === 0) return;
    setSaveLoading(true);
    try {
      const completedAnswers: Record<string, AnswerState> = { ...answers };
      for (const q of questions) {
        if (!completedAnswers[q.id]?.submitted) {
          completedAnswers[q.id] = { selectedIds: [], submitted: true, isCorrect: false };
        }
      }
      setAnswers(completedAnswers);

      const topicBuckets: Record<number, { correct: number; total: number; classSubjectId?: number }> = {};
      const questionResults: { questionId: string; topicId: number; isCorrect: boolean; isFromWrongPool?: boolean }[] = [];
      for (const q of questions) {
        const ans = completedAnswers[q.id];
        if (!topicBuckets[q.topic_id]) topicBuckets[q.topic_id] = { correct: 0, total: 0 };
        topicBuckets[q.topic_id].total += 1;
        if (ans?.isCorrect) topicBuckets[q.topic_id].correct += 1;
        questionResults.push({ questionId: q.id, topicId: q.topic_id, isCorrect: Boolean(ans?.isCorrect), isFromWrongPool: q.isFromWrongPool });
      }

      const topicToSubject: Record<number, number> = {};
      books.forEach((b) => b.chapters.forEach((c) => c.topics.forEach((t) => { topicToSubject[t.id] = b.class_subject_id; })));
      const results = Object.entries(topicBuckets).map(([topicId, v]) => ({
        topicId: Number(topicId),
        classSubjectId: topicToSubject[Number(topicId)],
        correctCount: v.correct,
        totalCount: v.total,
      }));

      await submitPracticeSession({ results, questionResults });

      const correct = Object.values(completedAnswers).filter((a) => a.isCorrect).length;
      const total = questions.length;
      const incorrect = Math.max(0, total - correct);
      const percent = total > 0 ? Math.round((correct / total) * 100) : 0;

      const reviewItems: PracticeReviewItem[] = questions.map((q) => ({
        questionId: q.id,
        type: q.type,
        questionText: jsonToText(q.content),
        explanationText: jsonToText(q.explanation),
        options: q.options.map((o) => ({ id: o.id, text: jsonToText(o.content), isCorrect: o.isCorrect })),
        selectedIds: completedAnswers[q.id]?.selectedIds ?? [],
        isCorrect: Boolean(completedAnswers[q.id]?.isCorrect),
      }));

      resetQuizState();
      navigation.navigate('PracticeResult', { total, correct, incorrect, percent, reviewItems });
    } catch (e) {
      setQuizError(e instanceof Error ? e.message : 'Failed to save practice session');
    } finally {
      setSaveLoading(false);
    }
  }, [answers, books, navigation, questions, resetQuizState]);

  useEffect(() => {
    if (!showQuiz || timerMode === 'none' || timeLeft === null || timeLeft > 0 || saveLoading || Boolean(quizError)) return;
    void finalizeAndSave();
  }, [finalizeAndSave, quizError, saveLoading, showQuiz, timeLeft, timerMode]);

  // Offline sync protection for RN (web uses sendBeacon)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (appState.match(/active/) && nextAppState.match(/inactive|background/) && showQuiz && !saveLoading) {
        void finalizeAndSave();
      }
      setAppState(nextAppState);
    });
    return () => subscription.remove();
  }, [appState, finalizeAndSave, saveLoading, showQuiz]);

  useFocusEffect(
    useCallback(() => {
      const unsubscribe = navigation.addListener('beforeRemove', (e) => {
        if (showQuiz && currentIndex < questions.length && !saveLoading) {
          e.preventDefault();
          void finalizeAndSave();
        }
      });
      return unsubscribe;
    }, [currentIndex, finalizeAndSave, navigation, questions.length, saveLoading, showQuiz])
  );

  const startQuiz = async () => {
    if (!canStart) return;
    setQuizLoading(true);
    setQuizError(null);
    try {
      const data = await fetchPracticeQuestions({
        topicIds: finalTopicIds,
        limit: questionCount,
        questionTypes: selectedQuestionTypes,
      });
      if (data.questions.length === 0) {
        setQuizError('No questions found for this selection. Try another format or topic.');
        return;
      }
      setQuestions(data.questions);
      setCurrentIndex(0);
      setAnswers({});
      setShowQuiz(true);
      setFeedbackPopup({ visible: false, isCorrect: true, text: '' });
      setTimeLeft(timerMode !== 'none' && timerValue > 0 ? timerValue : null);
    } catch (e) {
      setQuizError(e instanceof Error ? e.message : 'Could not start quiz');
    } finally {
      setQuizLoading(false);
    }
  };

  const toggleOption = (optionId: string) => {
    if (!currentQuestion) return;
    const prev = answers[currentQuestion.id];
    if (prev?.submitted) return;
    const selected = [optionId];
    const isCorrect = evaluateAnswer(currentQuestion, selected);
    setAnswers((a) => ({ ...a, [currentQuestion.id]: { selectedIds: selected, submitted: true, isCorrect } }));
  };

  const goNext = () => {
    if (!currentQuestion) return;
    if (timerMode === 'per_question' && timerValue > 0) setTimeLeft(timerValue);
    setCurrentIndex((idx) => Math.min(questions.length - 1, idx + 1));
    setFeedbackPopup({ visible: false, isCorrect: true, text: '' });
  };

  const goPrev = () => {
    if (timerMode === 'per_question' && timerValue > 0) setTimeLeft(timerValue);
    setCurrentIndex((idx) => Math.max(0, idx - 1));
    setFeedbackPopup({ visible: false, isCorrect: true, text: '' });
  };

  const parseCustomTimerToSeconds = useCallback((rawValue: string) => {
    const parsed = Number(rawValue.trim());
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return 0;
    }
    const whole = Math.floor(parsed);
    return timerMode === 'total_session' ? whole * 60 : whole;
  }, [timerMode]);

  const applyCustomTimerValue = useCallback(() => {
    setTimerValue(parseCustomTimerToSeconds(customTimerInput));
  }, [customTimerInput, parseCustomTimerToSeconds]);

  if (showQuiz) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scroll}>
          <View style={styles.quizTopRow}>
            <Pressable onPress={() => setQuitConfirmVisible(true)} style={styles.quitBtn}>
              <MaterialIcons name="close" size={15} color={themeColors.textSecondary} />
              <Text style={styles.quitText}>Quit Session</Text>
            </Pressable>
            <View style={styles.counterPill}>
              <Text style={styles.counterPillText}>{currentIndex + 1}/{questions.length}</Text>
            </View>
          </View>
          {timeLeft !== null ? <Text style={styles.timerLive}>Time Left: {timeLeft}s</Text> : null}
          {quizError ? <Text style={styles.qLimitWarn}>{quizError}</Text> : null}

          {currentQuestion ? (
            <View style={styles.outerCard}>
              <View style={styles.cardContent}>
                <View style={styles.typePill}><Text style={styles.typePillText}>{currentQuestion.type} - Multiple Choice Question</Text></View>
                <View style={styles.questionBox}>
                  <Text style={styles.questionText}>{jsonToText(currentQuestion.content) || 'Question'}</Text>
                  <Text style={styles.questionHint}>Select one answer</Text>
                </View>
                {currentQuestion.options.map((opt, index) => {
                  const selected = currentAnswer?.selectedIds.includes(opt.id);
                  const submitted = Boolean(currentAnswer?.submitted);
                  const correct = opt.isCorrect;
                  const selectedCorrect = submitted && selected && correct;
                  const selectedWrong = submitted && selected && !correct;
                  const selectedPending = !submitted && selected;
                  return (
                    <Pressable
                      key={opt.id}
                      style={[
                        styles.optionBtn,
                        selectedPending && styles.optionBtnSelected,
                        selectedCorrect && styles.optionBtnCorrect,
                        selectedWrong && styles.optionBtnWrong,
                      ]}
                      onPress={() => toggleOption(opt.id)}
                    >
                      <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                        {String.fromCharCode(65 + index)}. {jsonToText(opt.content)}
                      </Text>
                    </Pressable>
                  );
                })}

                {currentAnswer?.submitted ? (
                  <View style={styles.postSubmitRow}>
                    <Pressable
                      style={styles.explainBtn}
                      onPress={() => {
                        const isCorrect = Boolean(currentAnswer?.isCorrect);
                        setFeedbackPopup({
                          visible: true,
                          isCorrect,
                          text: isCorrect ? 'Correct Answer!' : 'Wrong Answer!',
                        });
                      }}
                    >
                      <Text style={styles.explainBtnText}>View Explanation</Text>
                    </Pressable>
                    <View style={styles.correctInline}>
                      <Text style={[styles.correctInlineText, !currentAnswer.isCorrect && styles.correctInlineTextWrong]}>
                        {currentAnswer.isCorrect ? 'Correct Answer!' : 'Wrong Answer!'}
                      </Text>
                    </View>
                  </View>
                ) : null}

                <View style={styles.navRow}>
                  <Pressable style={[styles.navBtnGhost, currentIndex === 0 && styles.startBtnDisabled]} disabled={currentIndex === 0} onPress={goPrev}>
                    <Text style={styles.navBtnGhostText}>Previous</Text>
                  </Pressable>
                  {currentIndex < questions.length - 1 ? (
                    <Pressable style={[styles.navBtn, !currentAnswer?.submitted && styles.startBtnDisabled]} onPress={goNext} disabled={!currentAnswer?.submitted}><Text style={styles.navBtnText}>Next</Text></Pressable>
                  ) : (
                    <Pressable style={[styles.navBtn, (saveLoading || !currentAnswer?.submitted) && styles.startBtnDisabled]} onPress={() => void finalizeAndSave()} disabled={saveLoading || !currentAnswer?.submitted}>
                      {saveLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.navBtnText}>Finish</Text>}
                    </Pressable>
                  )}
                </View>
              </View>
            </View>
          ) : (
            <ActivityIndicator />
          )}

          {feedbackPopup.visible ? (
            <PracticePopupShell tint={blurTint} cardStyle={[styles.correctPopup, popupCardDynamicStyle]}>
              <Pressable
                onPress={() => setFeedbackPopup({ visible: false, isCorrect: true, text: '' })}
                hitSlop={8}
                style={styles.correctPopupCloseBtn}
              >
                <MaterialIcons name="close" size={20} color={themeColors.textSecondary} />
              </Pressable>
              <View style={styles.correctPopupTitleRow}>
                <MaterialIcons
                  name={feedbackPopup.isCorrect ? 'check-circle' : 'cancel'}
                  size={28}
                  color={feedbackPopup.isCorrect ? '#10B981' : '#DC2626'}
                />
                <Text style={[styles.correctPopupText, !feedbackPopup.isCorrect && styles.wrongPopupText]}>
                  {feedbackPopup.text}
                </Text>
              </View>
              <Pressable
                style={[styles.correctPopupBtn, !feedbackPopup.isCorrect && styles.wrongPopupBtn]}
                onPress={() => setFeedbackPopup({ visible: false, isCorrect: true, text: '' })}
              >
                <Text style={styles.correctPopupBtnText}>Got it</Text>
              </Pressable>
            </PracticePopupShell>
          ) : null}

          {quitConfirmVisible ? (
            <PracticePopupShell tint={blurTint} cardStyle={[styles.quitConfirmCard, popupCardDynamicStyle]}>
              <View style={styles.quitTitleRow}>
                <View style={styles.quitWarnIconWrap}>
                  <MaterialIcons name="warning-amber" size={15} color="#CA8A04" />
                </View>
                <Text style={styles.quitConfirmTitle}>Abandon Session?</Text>
              </View>
              <Text style={styles.quitConfirmBody}>
                Your progress in this session will be lost. Are you sure you want to leave?
              </Text>
              <View style={styles.quitActionsRow}>
                <Pressable style={styles.quitContinueBtn} onPress={() => setQuitConfirmVisible(false)}>
                  <Text style={styles.quitContinueText}>Continue</Text>
                </Pressable>
                <Pressable
                  style={styles.quitExitBtn}
                  onPress={() => {
                    setQuitConfirmVisible(false);
                    resetQuizState();
                  }}
                >
                  <Text style={styles.quitExitText}>Quit</Text>
                </Pressable>
              </View>
            </PracticePopupShell>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.pageTitle}>Practice Center</Text>
        <Text style={styles.pageSubtitle}>Master your topics with personalized practice sessions.</Text>
        {loading ? <View style={styles.skeletonCard} /> : null}
        {error ? <Text style={styles.qLimitWarn}>{error}</Text> : null}
        {!loading && !error ? (
          <View style={styles.outerCard}>
            <View style={styles.cardHeader}>
              <View style={styles.modeRow}>
                <Pressable onPress={() => setSessionMode('PRACTICE')} style={[styles.modeBtn, sessionMode === 'PRACTICE' && styles.modeBtnActive]}><Text style={[styles.modeBtnText, sessionMode === 'PRACTICE' && styles.modeBtnTextActive]}>Practice</Text></Pressable>
                <Pressable onPress={() => setSessionMode('EXAM')} style={[styles.modeBtn, sessionMode === 'EXAM' && styles.modeBtnExamActive]}><Text style={[styles.modeBtnText, sessionMode === 'EXAM' && styles.modeBtnTextActive]}>Exam</Text></Pressable>
              </View>
              <Text style={styles.cardTitle}>{sessionMode === 'PRACTICE' ? 'Practice Session Setup' : 'Exam Mode Setup'}</Text>
              <Text style={styles.cardDesc}>{sessionMode === 'PRACTICE' ? 'Pick the books, chapters, and topics you want to practise.' : 'Exam mode is coming soon — switch to Practice to continue.'}</Text>
            </View>

            <View style={styles.cardContent}>
              <Text style={styles.stepLabel}>Step 1 · Choose Scope</Text>
              <PracticeScopeMultiSelect
                label="Books"
                icon={<MaterialIcons name="menu-book" size={14} color="#615FFF99" />}
                options={bookOptions}
                selected={selectedBookIds}
                onChange={handleBookChange}
                placeholder="Select books..."
              />
              <PracticeScopeMultiSelect
                label="Chapters"
                icon={<MaterialIcons name="layers" size={14} color="#615FFF99" />}
                options={chapterOptions}
                selected={selectedChapterIds}
                onChange={handleChapterChange}
                placeholder="Select chapters..."
                disabled={selectedBookIds.length === 0}
                disabledReason="Select a book first"
              />
              <PracticeScopeMultiSelect
                label="Topics"
                icon={<MaterialIcons name="description" size={14} color="#615FFF99" />}
                options={topicOptions}
                selected={selectedTopicIds}
                onChange={setSelectedTopicIds}
                placeholder="Select topics (optional)..."
                disabled={selectedBookIds.length === 0}
                disabledReason="Select a book first"
              />

              {hasScope ? (
                <View style={styles.pillRow}>
                  <Text style={styles.pillPrefix}>Selected:</Text>
                  <View style={styles.pillPrimary}><Text style={styles.pillPrimaryText}>{finalTopicIds.length} topic{finalTopicIds.length === 1 ? '' : 's'}</Text></View>
                  <View style={styles.pillMuted}><Text style={styles.pillMutedText}>{maxQuestions} question available</Text></View>
                  <Pressable
                    style={styles.clearAllBtn}
                    onPress={() => {
                      setSelectedBookIds([]);
                      setSelectedChapterIds([]);
                      setSelectedTopicIds([]);
                    }}
                  >
                    <MaterialIcons name="close" size={12} color={themeColors.textSecondary} />
                    <Text style={styles.clearAllText}>Clear all</Text>
                  </Pressable>
                </View>
              ) : null}

              {hasScope ? (
                <View style={styles.step2}>
                  <Text style={styles.stepLabel}>Step 2 · Configure Session</Text>
                  <View style={styles.qLimitBlock}>
                    <Text style={styles.qLimitTitle}>Question Limit</Text>
                    <View style={styles.qLimitStepper}>
                      <Pressable style={[styles.stepperBtn, questionCount <= 1 && styles.startBtnDisabled]} disabled={questionCount <= 1} onPress={() => setQuestionCount((v) => Math.max(1, v - 1))}><Text style={styles.stepperBtnText}>−</Text></Pressable>
                      <View style={styles.stepperValueWrap}><Text style={styles.stepperValue}>{questionCount} / {maxQuestions}</Text></View>
                      <Pressable style={[styles.stepperBtn, questionCount >= maxQuestions && styles.startBtnDisabled]} disabled={questionCount >= maxQuestions} onPress={() => setQuestionCount((v) => Math.min(maxQuestions, v + 1))}><Text style={styles.stepperBtnText}>+</Text></Pressable>
                    </View>
                    <View style={styles.qLimitBarTrack}>
                      <View style={[styles.qLimitBarFill, { width: `${maxQuestions > 0 ? (questionCount / maxQuestions) * 100 : 0}%` }]} />
                      <View
                        style={[
                          styles.qLimitBarThumb,
                          { left: `${maxQuestions > 0 ? (questionCount / maxQuestions) * 100 : 0}%` },
                        ]}
                      />
                    </View>
                  </View>

                  <View style={styles.formatsBlock}>
                    <Text style={styles.qLimitTitle}>Question Formats</Text>
                    <View style={styles.formatChips}>
                      {FORMAT_LIST.map((fmt) => {
                        const on = selectedQuestionTypes.includes(fmt.id);
                        return (
                          <Pressable
                            key={fmt.id}
                            style={[styles.formatChip, on && styles.formatChipOn]}
                            onPress={() => {
                              setSelectedQuestionTypes((prev) => {
                                if (on) return prev.length > 1 ? prev.filter((x) => x !== fmt.id) : prev;
                                return [...prev, fmt.id];
                              });
                            }}
                          >
                            <MaterialIcons name={fmt.icon} size={14} color={on ? '#FFFFFF' : themeColors.textSecondary} />
                            <Text style={on ? styles.formatChipOnText : styles.formatChipText}>{fmt.label}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>

                  <View style={styles.timerBlock}>
                    <Text style={styles.qLimitTitle}>Timer</Text>
                    <View style={styles.timerToggle}>
                      <Pressable style={[styles.timerOpt, timerMode === 'none' && styles.timerOptOn]} onPress={() => { setTimerMode('none'); setTimerValue(0); setCustomTimerInput(''); }}><Text style={timerMode === 'none' ? styles.timerOptOnText : styles.timerOptText}>Off</Text></Pressable>
                      <Pressable style={[styles.timerOpt, timerMode === 'per_question' && styles.timerOptOn]} onPress={() => { setTimerMode('per_question'); setTimerValue(0); setCustomTimerInput(''); }}>
                        <MaterialCommunityIcons name="timer-outline" size={14} color={timerMode === 'per_question' ? themeColors.primary : themeColors.textSecondary} />
                        <Text style={timerMode === 'per_question' ? styles.timerOptOnText : styles.timerOptText}>Per Question</Text>
                      </Pressable>
                      <Pressable style={[styles.timerOpt, timerMode === 'total_session' && styles.timerOptOn]} onPress={() => { setTimerMode('total_session'); setTimerValue(0); setCustomTimerInput(''); }}>
                        <MaterialCommunityIcons name="timer-sand" size={14} color={timerMode === 'total_session' ? themeColors.primary : themeColors.textSecondary} />
                        <Text style={timerMode === 'total_session' ? styles.timerOptOnText : styles.timerOptText}>Total Session</Text>
                      </Pressable>
                    </View>
                    {timerMode !== 'none' ? (
                      <View style={styles.timerPresetsWrap}>
                        <View style={styles.timerPresets}>
                          {(timerMode === 'per_question' ? TIMER_PRESETS.per_question : TIMER_PRESETS.total_session).map((sec) => (
                            <Pressable key={sec} style={[styles.timerPresetBtn, timerValue === sec && styles.timerPresetBtnOn]} onPress={() => { setTimerValue(sec); setCustomTimerInput(''); }}>
                              <Text style={[styles.timerPresetText, timerValue === sec && styles.timerPresetTextOn]}>{timerMode === 'per_question' ? `${sec}s` : `${sec / 60}m`}</Text>
                            </Pressable>
                          ))}
                        </View>
                        <View style={styles.customTimerRow}>
                          <Text style={styles.customTimerLabel}>Custom Time</Text>
                          <View style={styles.customTimerInputWrap}>
                            <TextInput
                              style={styles.customTimerInput}
                              value={customTimerInput}
                              onChangeText={(value) => {
                                const digitsOnly = value.replace(/[^0-9]/g, '');
                                setCustomTimerInput(digitsOnly);
                                setTimerValue(parseCustomTimerToSeconds(digitsOnly));
                              }}
                              onBlur={applyCustomTimerValue}
                              onSubmitEditing={applyCustomTimerValue}
                              keyboardType="number-pad"
                              placeholder={timerMode === 'total_session' ? 'Minutes' : 'Seconds'}
                              placeholderTextColor={themeColors.textSecondary}
                              returnKeyType="done"
                            />
                            <Text style={styles.customTimerUnit}>{customTimerUnit}</Text>
                          </View>
                        </View>
                      </View>
                    ) : null}
                    {timerSelectionRequired ? (
                      <View style={styles.timerWarnRow}>
                        <MaterialIcons name="error-outline" size={14} color="#F59E0B" />
                        <Text style={styles.timerWarnText}>Pick a timer value above to activate the timer.</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              ) : null}
            </View>

            <View style={styles.cardFooter}>
              {quizError ? <Text style={styles.qLimitWarn}>{quizError}</Text> : null}
              {selectedBookIds.length === 0 ? (
                <Text style={styles.footerInfoText}>Select at least one book to begin.</Text>
              ) : null}
              <Pressable style={[styles.startBtn, (!canStart || quizLoading) && styles.startBtnDisabled]} disabled={!canStart || quizLoading} onPress={() => void startQuiz()}>
                {quizLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.startBtnText}>Start Session Now</Text>}
              </Pressable>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (themeColors: ReturnType<typeof useThemeColors>) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: themeColors.background },
  scrollView: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 32 },
  pageTitle: { fontSize: 28, fontFamily: fontFamily.nunitoExtraBold, color: themeColors.text, marginBottom: 6 },
  pageSubtitle: { fontSize: 14, fontFamily: fontFamily.nunitoRegular, color: themeColors.textSecondary, marginBottom: 20, lineHeight: 20 },
  skeletonCard: { height: 120, borderRadius: 16, backgroundColor: themeColors.input },
  outerCard: { borderRadius: 24, borderWidth: 2, borderBottomWidth: 8, borderColor: themeColors.border, overflow: 'hidden', backgroundColor: themeColors.surface },
  cardHeader: { backgroundColor: themeColors.input, borderBottomWidth: 1, borderBottomColor: themeColors.border, paddingHorizontal: 16, paddingVertical: 20, gap: 16 },
  cardContent: { backgroundColor: themeColors.surface, paddingHorizontal: 20, paddingVertical: 24, gap: 16 },
  cardFooter: { backgroundColor: themeColors.input, borderTopWidth: 1, borderTopColor: themeColors.border, paddingHorizontal: 16, paddingVertical: 20, gap: 12, alignItems: 'center' },
  modeRow: { flexDirection: 'row', gap: 12 },
  modeBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 12, borderWidth: 2, borderColor: themeColors.border, backgroundColor: themeColors.surface },
  modeBtnActive: { backgroundColor: themeColors.primary, borderColor: themeColors.primary },
  modeBtnExamActive: { backgroundColor: '#EA580C', borderColor: '#EA580C' },
  modeBtnText: { fontSize: 14, fontFamily: fontFamily.nunitoBold, color: themeColors.textSecondary },
  modeBtnTextActive: { color: '#FFFFFF' },
  cardTitle: { fontSize: 22, fontFamily: fontFamily.nunitoBold, color: themeColors.primary },
  cardDesc: { fontSize: 14, fontFamily: fontFamily.nunitoRegular, color: themeColors.textSecondary },
  stepLabel: { fontSize: 11, fontFamily: fontFamily.nunitoBold, color: themeColors.textSecondary, letterSpacing: 1.5, textTransform: 'uppercase' },
  qLimitTitle: { fontSize: 15, fontFamily: fontFamily.nunitoBold, color: themeColors.text },
  selectBlock: { gap: 6 },
  selectLabel: { fontSize: 12, color: themeColors.textSecondary, fontFamily: fontFamily.nunitoBold },
  selectInput: { borderWidth: 1, borderColor: themeColors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: themeColors.surface },
  selectInputText: { color: themeColors.text, fontFamily: fontFamily.nunitoSemiBold, fontSize: 13 },
  quickRow: { flexDirection: 'row', gap: 8 },
  quickBtn: { borderWidth: 1, borderColor: themeColors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: themeColors.input },
  quickBtnText: { color: themeColors.textSecondary, fontFamily: fontFamily.nunitoBold, fontSize: 11 },
  qLimitBlock: { gap: 10 },
  qLimitStepper: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  qLimitBarTrack: { height: 8, borderRadius: 999, backgroundColor: themeColors.border, marginTop: 2, overflow: 'visible' },
  qLimitBarFill: { height: '100%', borderRadius: 999, backgroundColor: themeColors.primary },
  qLimitBarThumb: {
    position: 'absolute',
    top: -4,
    width: 16,
    height: 16,
    marginLeft: -8,
    borderRadius: 999,
    backgroundColor: themeColors.primary,
    borderWidth: 2,
    borderColor: themeColors.surface,
  },
  stepperBtn: { minWidth: 44, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, borderWidth: 2, borderColor: themeColors.border, backgroundColor: themeColors.surface, alignItems: 'center' },
  stepperValueWrap: { borderWidth: 1, borderColor: themeColors.primary + '55', backgroundColor: themeColors.primary + '1A', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  stepperValue: { color: themeColors.primary, fontFamily: fontFamily.nunitoBold, fontSize: 13 },
  startBtnDisabled: { opacity: 0.45 },
  stepperBtnText: { fontSize: 20, fontFamily: fontFamily.nunitoBold, color: themeColors.primary },
  formatsBlock: { gap: 8 },
  formatChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  formatChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, borderWidth: 2, borderColor: themeColors.border, backgroundColor: themeColors.surface },
  formatChipOn: { backgroundColor: themeColors.primary, borderColor: themeColors.primary },
  formatChipText: { fontSize: 13, fontFamily: fontFamily.nunitoBold, color: themeColors.textSecondary },
  formatChipOnText: { fontSize: 13, fontFamily: fontFamily.nunitoBold, color: '#FFFFFF' },
  timerBlock: { gap: 8 },
  timerToggle: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, backgroundColor: themeColors.input, padding: 4, borderRadius: 12, alignSelf: 'flex-start' },
  timerOpt: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8 },
  timerOptOn: { backgroundColor: themeColors.surface, borderWidth: 1, borderColor: themeColors.border },
  timerOptText: { fontSize: 13, fontFamily: fontFamily.nunitoBold, color: themeColors.textSecondary },
  timerOptOnText: { fontSize: 13, fontFamily: fontFamily.nunitoBold, color: themeColors.primary },
  timerPresetsWrap: { gap: 10 },
  timerPresets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  timerPresetBtn: { borderWidth: 1, borderColor: themeColors.border, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: themeColors.surface },
  timerPresetBtnOn: { borderColor: themeColors.primary, backgroundColor: themeColors.primary + '1A' },
  timerPresetText: { color: themeColors.textSecondary, fontFamily: fontFamily.nunitoBold, fontSize: 12 },
  timerPresetTextOn: { color: themeColors.primary },
  customTimerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: themeColors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: themeColors.input },
  customTimerLabel: { color: themeColors.text, fontFamily: fontFamily.nunitoBold, fontSize: 13 },
  customTimerInputWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: themeColors.primary, borderRadius: 12, backgroundColor: themeColors.surface, paddingHorizontal: 10 },
  customTimerInput: { flex: 1, minHeight: 38, color: themeColors.text, fontFamily: fontFamily.nunitoSemiBold, fontSize: 14 },
  customTimerUnit: { color: themeColors.textSecondary, fontFamily: fontFamily.nunitoBold, fontSize: 13, marginLeft: 8, textTransform: 'lowercase' },
  timerWarnRow: { marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 6 },
  timerWarnText: { color: '#F59E0B', fontSize: 12, fontFamily: fontFamily.nunitoSemiBold },
  startBtn: { width: '100%', maxWidth: 360, backgroundColor: themeColors.primary, paddingVertical: 16, paddingHorizontal: 20, borderRadius: 16, alignItems: 'center' },
  startBtnText: { fontSize: 18, fontFamily: fontFamily.nunitoExtraBold, color: '#FFFFFF' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingTop: 8 },
  pillPrefix: { fontSize: 11, fontFamily: fontFamily.nunitoBold, color: themeColors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  pillPrimary: { backgroundColor: themeColors.primary + '1A', borderWidth: 1, borderColor: themeColors.primary + '55', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  pillPrimaryText: { fontSize: 12, fontFamily: fontFamily.nunitoBold, color: themeColors.primary },
  pillMuted: { backgroundColor: themeColors.input, borderWidth: 1, borderColor: themeColors.border, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  pillMutedText: { fontSize: 12, fontFamily: fontFamily.nunitoBold, color: themeColors.textSecondary },
  clearAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  clearAllText: { fontSize: 12, color: themeColors.textSecondary, fontFamily: fontFamily.nunitoSemiBold },
  step2: { marginTop: 8, paddingTop: 24, borderTopWidth: 1, borderTopColor: themeColors.border, gap: 24 },
  qLimitWarn: { marginTop: 4, fontSize: 13, fontFamily: fontFamily.nunitoBold, color: '#B91C1C', textAlign: 'center' },
  footerInfoText: { fontSize: 12, color: themeColors.textSecondary, fontFamily: fontFamily.nunitoSemiBold, textAlign: 'center' },
  questionBox: { backgroundColor: '#09A63E', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 14, gap: 4 },
  questionText: { fontSize: 24, color: '#FFFFFF', fontFamily: fontFamily.nunitoBold, lineHeight: 32 },
  questionHint: { fontSize: 13, color: '#D1FAE5', fontFamily: fontFamily.nunitoSemiBold },
  typePill: { alignSelf: 'flex-start', backgroundColor: '#6D4EFF', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  typePillText: { color: '#FFFFFF', fontSize: 10, fontFamily: fontFamily.nunitoBold },
  optionBtn: { borderWidth: 2, borderColor: themeColors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 12, backgroundColor: themeColors.surface },
  optionBtnSelected: { borderColor: '#09A63E', backgroundColor: '#09A63E' },
  optionBtnCorrect: { borderColor: '#16A34A', backgroundColor: '#16A34A' },
  optionBtnWrong: { borderColor: '#DC2626', backgroundColor: '#DC2626' },
  optionText: { fontSize: 14, fontFamily: fontFamily.nunitoRegular, color: themeColors.text },
  optionTextSelected: { fontFamily: fontFamily.nunitoBold, color: '#FFFFFF' },
  explainBtn: { alignSelf: 'flex-start', backgroundColor: '#16A34A', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  explainBtnText: { color: '#FFFFFF', fontFamily: fontFamily.nunitoBold, fontSize: 13 },
  postSubmitRow: { marginTop: 2, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  correctInline: { backgroundColor: themeColors.input, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  correctInlineText: { color: '#16A34A', fontFamily: fontFamily.nunitoBold, fontSize: 14 },
  correctInlineTextWrong: { color: '#DC2626' },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, gap: 12 },
  navBtn: { minWidth: 88, backgroundColor: themeColors.primary, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center' },
  navBtnGhost: { minWidth: 88, backgroundColor: themeColors.input, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center' },
  navBtnGhostText: { color: themeColors.textMuted, fontFamily: fontFamily.nunitoBold, fontSize: 14 },
  navBtnText: { color: '#FFFFFF', fontFamily: fontFamily.nunitoBold, fontSize: 14 },
  timerLive: { color: themeColors.primary, fontFamily: fontFamily.nunitoBold, marginBottom: 8 },
  correctPopup: { backgroundColor: themeColors.surface, borderRadius: 14, borderWidth: 1, borderColor: themeColors.border, paddingHorizontal: 18, paddingVertical: 18, gap: 16, elevation: 4, justifyContent: 'center', alignItems: 'center' },
  correctPopupCloseBtn: { position: 'absolute', top: 12, right: 12, zIndex: 2 },
  correctPopupTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  correctPopupText: { fontSize: 28, color: '#10B981', fontFamily: fontFamily.nunitoBold, textAlign: 'center' },
  wrongPopupText: { color: '#DC2626' },
  correctPopupBtn: { width: '90%', maxWidth: 320, backgroundColor: themeColors.primary, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  wrongPopupBtn: { backgroundColor: '#DC2626' },
  correctPopupBtnText: { color: '#FFFFFF', fontSize: 16, fontFamily: fontFamily.nunitoBold },
  quizTopRow: { marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  quitBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  quitText: { color: themeColors.textSecondary, fontFamily: fontFamily.nunitoSemiBold, fontSize: 13 },
  counterPill: { backgroundColor: '#6D4EFF', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  counterPillText: { color: '#FFFFFF', fontSize: 12, fontFamily: fontFamily.nunitoBold },
  quitConfirmCard: {
    backgroundColor: themeColors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: themeColors.border,
    padding: 14,
    gap: 12,
    elevation: 4,
    width: '100%',
    justifyContent: 'center',
  },
  quitTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    width: '100%',
  },
  quitWarnIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FDE68A',
    backgroundColor: '#FEF9C3',
  },
  quitConfirmTitle: {
    fontSize: 24,
    color: themeColors.text,
    fontFamily: fontFamily.nunitoBold,
    textAlign: 'center',
  },
  quitConfirmBody: {
    fontSize: 13,
    lineHeight: 18,
    color: themeColors.textSecondary,
    fontFamily: fontFamily.nunitoRegular,
    textAlign: 'center',
  },
  quitActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  quitContinueBtn: {
    flex: 1,
    backgroundColor: themeColors.input,
    borderRadius: 8,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quitContinueText: {
    color: themeColors.text,
    fontSize: 14,
    fontFamily: fontFamily.nunitoBold,
  },
  quitExitBtn: {
    flex: 1,
    backgroundColor: '#F56565',
    borderRadius: 8,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quitExitText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: fontFamily.nunitoBold,
  },
});
