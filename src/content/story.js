import { kindOf } from '../systems/parse.js';

// All story text lives here.
// Who is talking: a plain line is the player's own thought, so write it as "I".
// doubt(...) is their overthinking, guide(...) explains how to play. Tomorrow Me has his own lines below.
const doubt = (text) => ({ who: 'doubt', text });
const guide = (text) => ({ who: 'guide', text });

// PLACEHOLDERS: replace the tasks with the real things being put off.
export const DESK_TASK = {
  title: 'The assignment',
  body: 'This is due tomorrow. I have been saying that for a while.',
};

// spots: where the task waits. Each time it is postponed it moves to the next one.
export const TASKS = [
  {
    id: 'message', icon: 'letter', title: 'The unanswered message',
    body: 'It is three weeks old. If I reply now, I have to say sorry first.',
    done: 'Two lines. They were just happy to hear from me.',
    ifStart: 'Two lines, and the silence is over.', ifWait: 'Three weeks becomes three weeks and a day.', ifLetGo: 'No more guilt, and maybe no more friend.',
    letGo: 'Some conversations are allowed to end. I am ending this one.',
    spots: [[196, 262], [452, 300], [350, 148]],
  },
  {
    id: 'assignment', icon: 'book', title: 'The assignment',
    body: 'I have opened the file eleven times. It is still blank.',
    done: 'My first sentence was bad. My second one was fine.',
    ifStart: 'A bad first sentence that I can fix.', ifWait: 'The same blank page, with less time.', ifLetGo: 'I sleep tonight, and take the lower mark.',
    letGo: 'I will take the lower mark, and sleep.',
    spots: [[292, 208], [500, 196], [240, 330]],
  },
  {
    id: 'form', icon: 'form', title: 'The application form',
    body: 'I am on page 1 of 4. I can almost hear the deadline.',
    done: 'Sent. Whatever they say, it is off my back now.',
    ifStart: 'Page 2 of 4, and it stops chasing me.', ifWait: 'The deadline moves one day closer.', ifLetGo: 'That door closes, and I stop staring at it.',
    letGo: 'It was never really what I wanted.',
    spots: [[400, 232], [286, 150], [520, 262]],
  },
  {
    id: 'call', icon: 'phone', title: 'The phone call',
    body: 'I keep almost calling. Then it gets too late to call.',
    done: 'Four minutes. I had been dreading four minutes.',
    ifStart: 'A few awkward minutes, then it is over.', ifWait: 'I rehearse the same call all night again.', ifLetGo: 'I never know what they would have said.',
    letGo: 'I am not going to call. That is allowed.',
    spots: [[486, 168], [214, 200], [420, 320]],
  },
];

// Backup doubts for the built-in tasks, used when AI is unavailable.
export const DOUBTS = {
  message: ['What if they are angry?', 'What if it sounds fake?', 'What if they reply?', 'What if it is too late?', 'What if they forgot me?'],
  assignment: ['What if it is not good enough?', 'What if I have to redo it?', 'What if I misread the question?', 'What if everyone else is done?', 'What if I run out of time?'],
  form: ['What if they say no?', 'What if I fill it in wrong?', 'What if I am not ready?', 'What if they say yes?', 'What if I missed a page?'],
  call: ['What if I do not know what to say?', 'What if they pick up?', 'What if it takes an hour?', 'What if I am interrupting?', 'What if it is bad news?'],
};
const ANY_DOUBTS = ['What if it goes wrong?', 'What if I am not ready?', 'What if it takes forever?', 'What if I should have started sooner?', 'What if it is not good enough?'];
// Backup version of something the player typed.
export const ownTask = (text) => ({
  icon: kindOf(text).icon, title: text.length > 40 ? `${text.slice(0, 38)}...` : text, doubts: ANY_DOUBTS,
  body: 'This has been on my list for a while now.',
  ifStart: 'The first small step takes a few minutes.', ifWait: 'Relief tonight. The same thing tomorrow, heavier.', ifLetGo: 'It stays undone, and I stop carrying it.',
  done: 'That was smaller than it looked.', letGo: 'This is not mine to carry any more.',
});

// Backup lines for Tomorrow Me. {task} becomes the task's title.
export const TOMORROW = {
  return: 'You came back. Good. I kept thinking about "{task}".',
  firstTomorrow: 'You said tomorrow. Hi. I am tomorrow. I have "{task}" now.',
  heavy: 'I am not angry. I would just like to put some of this down.',
  faced: 'Oh. "{task}" is gone. I had forgotten what my hands felt like.',
  letgo: 'You are allowed to do that, you know. I will not miss it.',
  endEmpty: 'It is morning. You left me nothing to carry. If you miss one of them, you can still pick it up.',
  end: 'It is morning. Whatever is left, we will do the first small bit together.',
};
export const CARE = [
  'One of the things you wrote sounds heavier than a game.',
  'Please talk to someone you trust today. In India, Tele-MANAS is free, day and night: 14416.',
  'The dream will use an example list this time.',
];

// The opening, one caption per beat.
export const INTRO = [
  'Every night, my unfinished things are still waiting.',
  'And every night I say, "I\'ll do it tomorrow."',
  'It feels great. For a moment.',
  'But they never went away. Somebody has to carry them.',
  'Tomorrow, that somebody is me.',
  'What if we met tonight?',
];

// What makes a goodbye hard. The first one always comes, the others join in later.
export const GOODBYE_DOUBTS = ['What if I regret this?', 'What if I really wanted it?', 'What if I am just scared?', 'What if there is nothing left?'];

export const LINES = {
  bedroomStart: ['It is 11:47 PM.', 'I still have time to do one thing tonight.'],
  deskStart: ['Okay. I open the file. The cursor blinks.', doubt('What if it is not good enough?'), 'Maybe not tonight. I close the laptop.'],
  deskStartOwn: ['Okay. I sit down. I look at it. It looks at me.', doubt('What if it goes badly?'), 'Maybe not tonight. I stand up again.'],
  deskTomorrow: ['I will do it tomorrow.', 'I feel better already.'],
  decided: ['Tomorrow. I already decided.'],
  bedTooSoon: ['I could sleep.', 'But I have not dealt with that thing on my desk.'],
  window: ['Every other window is dark. I am the last one awake.'],
  clock: ['11:47. It was 9:30 a minute ago.'],
  shelf: ['Six books. I have read the first chapter of all of them.'],
  dreamStart: (own, painted, ai) => ['Where am I? It is so quiet here. And I feel so light.', 'Wait. Those are the things I keep putting off.', ...(own || painted ? [guide(`${`${ai ? 'AI built this world' : 'This world was built'} from ${own ? 'your to-do' : 'the example'} list.`}${painted ? ' Each landmark is one task. It lights up when you finish it.' : ''}`)] : []), guide('Walk up to a creature and press Enter. Choose to start it, leave it for tomorrow, or let it go.'), guide('Once you have made a choice about every creature, the gate at the end of the path opens.')],
  firstWeight: ['There it is again. It did not go away. It just went ahead of me.', guide('What you carry makes you older and slower. Finish it or let it go, and you get younger again.')],
  firstLetGo: (n) => [guide(`Letting go is allowed, but it has a price. You have ${n} ${n === 1 ? 'guide' : 'guides'} left for the maze ahead.`)],
  gateShut: (n) => [guide(`The gate is shut. ${n === 1 ? 'One creature is' : `${n} creatures are`} still waiting for you to choose. Follow the arrow.`)],
  gateOpen: ['I heard something open, further along the path.', guide('The gate is open. Follow the arrow to the light.')],
  tangleStart: (n) => ['So many ways to go. What if I pick the wrong one?', guide('Find the light on the far side. The arrow shows the direction, not the way.'), guide(n ? `Lost? Press Q to send a guide down every path. The gold one knows the way. You can do this ${n === 1 ? 'once' : `${n} times`}.` : 'You let go of so much that no guides are left. You will have to find the way yourself.')],
  tangleCarry: ['Oh no. What I was carrying got here first. It is in my way.'],
  tangleGone: ['It slipped past me, into tomorrow. I am still carrying it.'],
  noEcho: ['No guides left. I just have to pick a way and walk.'],
};

// Shown for an ending the player has not found yet.
export const ENDING_HINTS = {
  freedom: 'What if you finished more than you let go?',
  acceptance: 'What if you let go of half of it?',
  tomorrow: 'What if you carried something all the way through?',
  quiet: 'What if you let go of everything?',
};
export const ENDINGS = {
  freedom: { title: 'Freedom', text: 'Nothing is waiting for you. It was never as big as it looked.' },
  acceptance: { title: 'Acceptance', text: 'You put some of it down on purpose. That was not giving up.' },
  quiet: { title: 'Quiet', text: 'You let go of everything. Nothing is heavy now. Was there one you wanted to keep?' },
  tomorrow: { title: 'Tomorrow', text: 'You made it, still carrying some of it. Tomorrow is only one day away.' },
};
