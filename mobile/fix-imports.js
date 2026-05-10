/* eslint-disable no-undef, @typescript-eslint/no-require-imports */
const fs = require('fs');
const path = require('path');

const directoriesToScan = ['core', 'features', 'navigation', 'shared'];
const extensions = ['.ts', '.tsx'];
const rootDir = __dirname;

const replacements = [
  // CORE replacements
  { regex: /['"](\.\.\/)*api\/client['"]/g, to: "'@core/api/client'" },
  { regex: /['"](\.\.\/)*config\/env['"]/g, to: "'@core/config/env'" },
  { regex: /['"](\.\.\/)*constants\/storageKeys['"]/g, to: "'@core/constants/storageKeys'" },
  { regex: /['"](\.\.\/)*services\/storage\.service['"]/g, to: "'@core/services/storage.service'" },
  { regex: /['"](\.\.\/)*hooks\/useAuth['"]/g, to: "'@core/hooks/useAuth'" },
  { regex: /['"](\.\.\/)*hooks\/useThemeColors['"]/g, to: "'@core/hooks/useThemeColors'" },
  { regex: /['"](\.\.\/)*theme\/colors['"]/g, to: "'@core/theme/colors'" },
  { regex: /['"](\.\.\/)*theme\/fonts['"]/g, to: "'@core/theme/fonts'" },
  { regex: /['"](\.\.\/)*utils\/shadows['"]/g, to: "'@core/utils/shadows'" },
  { regex: /['"](\.\.\/)*utils\/tiptap-text['"]/g, to: "'@core/utils/tiptap-text'" },
  { regex: /['"](\.\.\/)*utils\/validators['"]/g, to: "'@core/utils/validators'" },

  // SHARED replacements
  { regex: /['"](\.\.\/)*context\/ThemeContext['"]/g, to: "'@shared/context/ThemeContext'" },
  { regex: /['"](\.\.\/)*components\/ContentViewer['"]/g, to: "'@shared/components/ContentViewer'" },
  { regex: /['"](\.\.\/)*components\/CustomInput['"]/g, to: "'@shared/components/CustomInput'" },

  // NAVIGATION replacements
  { regex: /['"](\.\.\/)*navigation\/types['"]/g, to: "'@navigation/types'" },
  { regex: /['"](\.\.\/)*types\/navigation\.types['"]/g, to: "'@navigation/types'" },
  { regex: /['"](\.\.\/)*navigation['"]/g, to: "'@navigation/index'" },
  { regex: /['"](\.\.\/)*navigation\/TopNavBar['"]/g, to: "'@navigation/TopNavBar'" },
  { regex: /['"](\.\.\/)*navigation\/Sidebar['"]/g, to: "'@navigation/Sidebar'" },

  // FEATURES - Auth
  { regex: /['"](\.\.\/)*context\/AuthContext['"]/g, to: "'@features/auth/context/AuthContext'" },
  { regex: /['"](\.\.\/)*api\/auth\.api['"]/g, to: "'@features/auth/api/auth.api'" },
  { regex: /['"](\.\.\/)*types\/auth\.types['"]/g, to: "'@features/auth/types/auth.types'" },
  { regex: /['"](\.\.\/)*screens\/LoginScreen['"]/g, to: "'@features/auth/screens/LoginScreen'" },

  // FEATURES - Shop
  { regex: /['"](\.\.\/)*context\/AvatarContext['"]/g, to: "'@features/shop/context/AvatarContext'" },
  { regex: /['"](\.\.\/)*api\/shop\.api['"]/g, to: "'@features/shop/api/shop.api'" },
  { regex: /['"](\.\.\/)*types\/shop-types['"]/g, to: "'@features/shop/types/shop-types'" },
  { regex: /['"](\.\.\/)*shop\/ShopScreen['"]/g, to: "'@features/shop/screens/ShopScreen'" },
  { regex: /['"]\.\.\/shop\/ShopScreen['"]/g, to: "'@features/shop/screens/ShopScreen'" },

  // FEATURES - Calendar
  { regex: /['"](\.\.\/)*api\/calendar\.api['"]/g, to: "'@features/calendar/api/calendar.api'" },
  { regex: /['"](\.\.\/)*types\/calendar\.types['"]/g, to: "'@features/calendar/types/calendar.types'" },
  { regex: /['"](\.\.\/)*components\/calendar['"]/g, to: "'@features/calendar/components'" },
  { regex: /['"]\.\.\/calendar\/(.*)['"]/g, to: "'@features/calendar/$1'" },

  // FEATURES - Revision
  { regex: /['"](\.\.\/)*api\/revision\.api['"]/g, to: "'@features/revision/api/revision.api'" },
  { regex: /['"](\.\.\/)*components\/FilterModal['"]/g, to: "'@features/revision/components/FilterModal'" },

  // FEATURES - Practice
  { regex: /['"](\.\.\/)*api\/completedBooks\.api['"]/g, to: "'@features/practice/api/completedBooks.api'" },
  { regex: /['"](\.\.\/)*api\/practiceSession\.api['"]/g, to: "'@features/practice/api/practiceSession.api'" },
  { regex: /['"](\.\.\/)*screens\/PracticeResultScreen['"]/g, to: "'@features/practice/screens/PracticeResultScreen'" },
  { regex: /['"](\.\.\/)*screens\/PracticeReviewScreen['"]/g, to: "'@features/practice/screens/PracticeReviewScreen'" },

  // FEATURES - Search
  { regex: /['"](\.\.\/)*api\/searchApi['"]/g, to: "'@features/search/api/searchApi'" },
  { regex: /['"](\.\.\/)*components\/search['"]/g, to: "'@features/search/components'" },

  // Relative imports fixing for screens
  { regex: /['"](\.\.\/)*screens\/HomeScreen['"]/g, to: "'@features/dashboard/screens/HomeScreen'" },
  { regex: /['"](\.\.\/)*screens\/MainTabScreen['"]/g, to: "'@features/dashboard/screens/MainTabScreen'" },
  { regex: /['"](\.\.\/)*screens\/PracticeScreen['"]/g, to: "'@features/practice/screens/PracticeScreen'" },
  { regex: /['"](\.\.\/)*screens\/RevisionNotesScreen['"]/g, to: "'@features/revision/screens/RevisionNotesScreen'" },
  { regex: /['"](\.\.\/)*screens\/TopicDetailScreen['"]/g, to: "'@features/revision/screens/TopicDetailScreen'" },
  { regex: /['"](\.\.\/)*screens\/CalendarScreen['"]/g, to: "'@features/calendar/screens/CalendarScreen'" },
  { regex: /['"](\.\.\/)*screens\/SearchScreen['"]/g, to: "'@features/search/screens/SearchScreen'" },

];

function scanDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      scanDir(fullPath);
    } else if (extensions.includes(path.extname(fullPath))) {
      processFile(fullPath);
    }
  }
}

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let originalContent = content;

  for (const rule of replacements) {
    content = content.replace(rule.regex, rule.to);
  }

  if (content !== originalContent) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated: ${filePath}`);
  }
}

directoriesToScan.forEach(dir => {
  const fullDirPath = path.join(rootDir, dir);
  if (fs.existsSync(fullDirPath)) {
    scanDir(fullDirPath);
  }
});

processFile(path.join(rootDir, 'App.tsx'));
