// All safety wording in the app lives in this file, so it can be reviewed in one place.
//
// NEEDS REVIEW: a qualified professional (for example her provider or a pelvic health
// physiotherapist) should check this wording and the symptom lists before she uses the app.
//
// The interface imports safety text from here and nowhere else. Change words here only.
// Symptom ids are saved in her logs, so do not rename or reuse them.

export const SAFETY = {
  notMedicalAdvice:
    'This app helps you keep track of your sessions. It is not medical advice and does not replace your provider. If you are unsure or worried, contact your provider.',

  timing:
    'If you had a C-section or any complication, ask your provider when it is right for you to start.',

  checkIn: {
    question: 'How are you today?',
    options: { good: 'Good', tired: 'Tired', off: 'Something feels off' },
  },

  feelsOff: {
    title: 'Rest today',
    body: 'Please don’t start a workout. Rest, and check in with your provider about how you feel. If it is severe or sudden, get emergency help now.',
  },

  tired: {
    title: 'A shorter one is fine',
    body: 'You can do the 8-minute version. It counts just as much.',
  },

  welcome: 'Tired? You can do the 8-minute version. Something feels off? Rest is the plan.',

  backToBack: 'That’s two days in a row. Fine if you feel good.',

  button: 'Something doesn’t feel right',

  chooser: {
    title: 'What are you noticing?',
    body: 'Stop moving while you choose. Check the emergency list first. If you are not sure which list fits, treat it as an emergency.',
  },

  provider: {
    title: 'Stop and contact your provider',
    action: 'Stop this workout. Contact your provider before you exercise again. If it is severe or getting worse, get emergency help.',
    symptoms: [
      { id: 'bleeding', label: 'New or heavier bleeding' },
      { id: 'pelvic-pressure', label: 'Heaviness, dragging or bulging in your pelvis or vagina' },
      { id: 'leaking', label: 'Leaking pee, poo or gas' },
      { id: 'pain', label: 'Pain' },
      { id: 'incision', label: 'Pain, redness, opening or fluid at an incision or stitches' },
    ],
  },

  emergency: {
    title: 'Stop and get emergency help',
    action: 'Stop now. Call your local emergency number (911 in the US). Do not drive yourself. Do not wait to see if it passes.',
    symptoms: [
      { id: 'chest-pain', label: 'Chest pain or pressure' },
      { id: 'breathing', label: 'Trouble breathing' },
      { id: 'fainting', label: 'Fainting or feeling about to faint' },
      { id: 'headache', label: 'Severe headache, or one that will not go away' },
      { id: 'vision', label: 'Changes in your vision' },
      { id: 'heavy-bleeding', label: 'Very heavy bleeding, such as soaking a pad in an hour, or large clots' },
      { id: 'calf', label: 'Pain, swelling, warmth or redness in a calf or leg' },
    ],
  },

  doming: {
    label: 'My belly is doming',
    title: 'Let’s make it easier',
    body: 'A ridge or cone shape down the middle of your belly means this is too much for now. That’s useful to know.',
    action: 'Switch to the easier version',
  },

  afterStop: {
    title: 'You did the right thing',
    body: 'Stopping when something feels wrong is good care. Rest now. Your plan will be here when you’re ready.',
  },

  noBreathHolding: 'Keep breathing. Breathe out as you work, and never hold your breath.',
} as const;
