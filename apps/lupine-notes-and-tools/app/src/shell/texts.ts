import { addLnTexts, addTexts, lnZhHans, setLanguages } from 'lupine.native.components';
import { zhCN } from './locales/zh-CN';
import { diaryZh } from '../pages/diary/zh-CN';
import { financeZh } from '../pages/finance/zh-CN';
import { mineZh } from '../pages/mine/zh-CN';
import { toolsZh } from '../pages/tools/zh-CN';

// English is in the code: t('notes.empty', 'No notes yet'); here the other languages. Each part of the app has its own
// file (addTexts adds to what is there).
addTexts('zh-CN', zhCN);
addTexts('zh-CN', diaryZh);
addTexts('zh-CN', financeZh);
addTexts('zh-CN', toolsZh);
addTexts('zh-CN', mineZh);
// and those of the controls (OK, Cancel, the months ...)
addLnTexts({ 'zh-Hans': lnZhHans });
setLanguages([
  { code: 'en', name: 'English' },
  { code: 'zh-CN', name: '简体中文' },
]);
