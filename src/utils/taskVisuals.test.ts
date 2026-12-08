import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFreePhotoSearchQuery,
  matchTaskVisualTheme,
  resolveTaskVisual,
  TASK_VISUAL_THEMES,
} from './taskVisuals';

test('matchTaskVisualTheme maps exam and study tasks to exam theme', () => {
  assert.equal(matchTaskVisualTheme('Math Exam tomorrow'), 'exam');
  assert.equal(matchTaskVisualTheme('UPSC pariksha revision notes'), 'exam');
  assert.equal(matchTaskVisualTheme('Physics exm prep'), 'exam');
});

test('matchTaskVisualTheme maps Sheikh Hasina (including typos) and Bangladesh tasks to bangladesh theme', () => {
  assert.equal(matchTaskVisualTheme('Sheikh Hasina speech summary'), 'bangladesh');
  assert.equal(matchTaskVisualTheme('shekh hasnia'), 'bangladesh');
  assert.equal(matchTaskVisualTheme('Bangladesh Dhaka report'), 'bangladesh');
  assert.equal(TASK_VISUAL_THEMES.bangladesh.label, 'Bangladesh');
});

test('matchTaskVisualTheme maps diverse real-world topics to distinct visual themes', () => {
  assert.equal(matchTaskVisualTheme('Modi summit Delhi'), 'india');
  assert.equal(matchTaskVisualTheme('Client video review'), 'video');
  assert.equal(matchTaskVisualTheme('Deploy React TypeScript app'), 'coding');
  assert.equal(matchTaskVisualTheme('IPL Cricket match night'), 'cricket');
  assert.equal(matchTaskVisualTheme('Morning gym workout'), 'fitness');
  assert.equal(matchTaskVisualTheme('Pay rent and EMI bills'), 'finance');
  assert.equal(matchTaskVisualTheme('Doctor appointment checkup'), 'medical');
  assert.equal(matchTaskVisualTheme('Order biryani for dinner'), 'food');
  assert.equal(matchTaskVisualTheme('Friend birthday party gift'), 'celebration');
  assert.equal(matchTaskVisualTheme('Practice guitar music'), 'music');
  assert.equal(matchTaskVisualTheme('Book flight ticket to Dubai'), 'travel');
  assert.equal(matchTaskVisualTheme('Review morning emails'), 'work');
});

test('resolveTaskVisual honors manual visualTheme override, customImageUrl, and auto-doodle fallback', () => {
  const overridden = resolveTaskVisual({
    title: 'Random note',
    notes: '',
    visualTheme: 'bangladesh',
    customImageUrl: 'data:image/jpeg;base64,abc',
  });
  assert.equal(overridden.theme.id, 'bangladesh');
  assert.equal(overridden.customImageUrl, 'data:image/jpeg;base64,abc');

  const customUnmatched = resolveTaskVisual({
    title: 'Organize balcony bonsai',
    notes: '',
  });
  assert.equal(customUnmatched.theme.id, 'doodle');

  const empty = resolveTaskVisual({ title: '', notes: '' });
  assert.equal(empty.theme.id, 'default');
});

test('buildFreePhotoSearchQuery normalizes Hinglish typos and strips filler words', () => {
  assert.equal(buildFreePhotoSearchQuery('shekh hasnia'), 'Sheikh Hasina Bangladesh');
  assert.equal(buildFreePhotoSearchQuery('exam'), 'Examination study');
  assert.equal(buildFreePhotoSearchQuery('Review Taj Mahal urgent task'), 'Taj Mahal');
});
