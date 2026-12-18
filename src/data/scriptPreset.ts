export type VoiceId = "Charon" | "Fenrir" | "Puck" | "Kore" | "Zephyr";
export type PacingMode = "slow" | "measured" | "tight";
export type SpeakerRole = "Narrator" | "Radio" | "OldMan" | "Protagonist";
export type AtmosphereType =
  | "snow"
  | "hearth"
  | "dawn"
  | "static"
  | "dust"
  | "crt"
  | "ash"
  | "window";

export interface ScriptBeat {
  id: string;
  indexLabel: string;
  title: string;
  speaker: SpeakerRole;
  cueNote?: string;
  text: string;
  style: string;
  pauseAfter: boolean;
  whisper: boolean;
  weight: number;
}

export interface ScenePreset {
  id: string;
  sceneNumber: string;
  title: string;
  timecode: string;
  atmosphere: AtmosphereType;
  synopsis: string;
  heroImage: string;
  heroAlt: string;
  heroCaption: string;
  propImage: string;
  propAlt: string;
  propKicker: string;
  propQuote: string;
  downloadFilename: string;
  beats: ScriptBeat[];
}

export interface VoiceOption {
  id: VoiceId;
  name: string;
  character: string;
  description: string;
}

export const STORY_META = {
  seriesTitle: "The Cabin That Wasn't Empty",
  subtitle: "A 10-minute animated suspense story",
  genre: "Psychological suspense · Mystery · Survival",
  totalRuntime: "00:00–10:00",
};

export const VOICE_OPTIONS: VoiceOption[] = [
  {
    id: "Charon",
    name: "Charon",
    character: "Deep & Resonant",
    description: "Low baritone register with grave authority and dark warmth.",
  },
  {
    id: "Fenrir",
    name: "Fenrir",
    character: "Husky & Textured",
    description: "Weathered, intimate campfire cadence with gritty undertone.",
  },
  {
    id: "Puck",
    name: "Puck",
    character: "Controlled & Crisp",
    description: "Measured mid-low voice with razor-sharp diction.",
  },
  {
    id: "Zephyr",
    name: "Zephyr",
    character: "Tense & Immediate",
    description: "Focused, reactive mid-range register suited for urgent dialogue.",
  },
  {
    id: "Kore",
    name: "Kore",
    character: "Calm & Clear",
    description: "Clean, steady articulation for crisp contrast.",
  },
];

export const DEFAULT_CAST_VOICES: Record<SpeakerRole, VoiceId> = {
  Narrator: "Charon",
  OldMan: "Fenrir",
  Radio: "Puck",
  Protagonist: "Zephyr",
};

export const SPEAKER_LABELS: Record<SpeakerRole, string> = {
  Narrator: "Narrator",
  Radio: "Radio Voice",
  OldMan: "Old Man",
  Protagonist: "Protagonist",
};

export const DEFAULT_VOICE_DIRECTION =
  "A deep, mature male narrator with a natural American English accent. Cinematic psychological thriller narration. Rich, resonant, slightly husky voice. Slow and controlled pacing, with natural breathing and dramatic pauses. Sound like someone telling a mysterious story around a campfire: begin calmly and conversationally, gradually build tension, and become darker and more intense during suspenseful revelations. Avoid robotic delivery, exaggerated acting, shouting, or an artificial horror voice. Maintain consistent vocal identity throughout.";

export const SCENES: ScenePreset[] = [
  {
    id: "scene-1",
    sceneNumber: "Scene 1",
    title: "The Perfect Place to Disappear",
    timecode: "00:00–01:00",
    atmosphere: "snow",
    synopsis:
      "Alone in a frozen mountain forest, you take shelter in an empty cabin—until a warm cup of tea and a handwritten warning shatter the calm.",
    heroImage: "/src/assets/images/cabin_frozen_forest_1797584620064.jpg",
    heroAlt:
      "Isolated wooden cabin glowing faintly in a dark snow-covered pine forest",
    heroCaption: "Snowstorm cabin exterior, single warm fireplace window",
    propImage: "/src/assets/images/steaming_tea_note_1797584619575.jpg",
    propAlt:
      "Steaming ceramic cup of tea beside a small folded handwritten note on a dark wooden cabin table",
    propKicker: "Scene 1 Key Prop · Dining Table",
    propQuote: "Don't go upstairs after midnight.",
    downloadFilename: "scene-1-the-perfect-place-to-disappear.wav",
    beats: [
      {
        id: "s1-beat-1",
        indexLabel: "01",
        title: "The Frozen Forest",
        speaker: "Narrator",
        text: `Imagine being completely alone in the middle of a frozen forest.

No internet. No phone signal. No neighbours. Just endless snow, freezing temperatures, and a small wooden cabin that you found while driving through the mountains.`,
        style:
          "Begin calmly and conversationally, warm campfire storyteller intimacy, gentle natural pauses.",
        pauseAfter: false,
        whisper: false,
        weight: 0.24,
      },
      {
        id: "s1-beat-2",
        indexLabel: "02",
        title: "False Sanctuary",
        speaker: "Narrator",
        text: `At first, it feels like a dream.

There's a fireplace, a comfortable chair, a kitchen full of supplies, and enough firewood to last several days.

Outside, the snow is falling harder.

You decide to stay inside until the storm passes.

You light the fireplace, make yourself a cup of coffee, and sit beside the window.

For the first time in weeks, everything feels peaceful.`,
        style:
          "Calm, grounded warmth with unhurried reflective rhythm, subtle ease before the turn.",
        pauseAfter: true,
        whisper: false,
        weight: 0.28,
      },
      {
        id: "s1-beat-3",
        indexLabel: "03",
        title: "The Unexplained Absence",
        speaker: "Narrator",
        text: `But there's something strange about this cabin.

The owner isn't here.

There are no family photographs, no personal belongings, and no signs that anyone has lived here recently.`,
        style:
          "Tone drops subtly darker, conversational warmth recedes into quiet suspicion and tension.",
        pauseAfter: false,
        whisper: false,
        weight: 0.18,
      },
      {
        id: "s1-beat-4",
        indexLabel: "04",
        title: "Still Warm",
        speaker: "Narrator",
        cueNote: "PAUSE — CAMERA SLOWLY ZOOMS INTO THE CUP",
        text: `Except for one thing.

On the dining table, there's a freshly prepared cup of tea.

And it's still warm.`,
        style:
          "Subtle vocal emphasis on mysterious discovery, deliberate suspenseful slowing on 'And it's still warm.'",
        pauseAfter: true,
        whisper: false,
        weight: 0.15,
      },
      {
        id: "s1-beat-5",
        indexLabel: "05",
        title: "The Handwritten Warning",
        speaker: "Narrator",
        text: `You look around.

Nobody.

You convince yourself that the previous visitor must have left it behind.

But then you notice something written on a small piece of paper beside it.

It says:

"Don't go upstairs after midnight."`,
        style:
          "Tense and intimate; deliberate pause before the final line, then deliver the warning in a hushed, chilling whisper.",
        pauseAfter: false,
        whisper: true,
        weight: 0.15,
      },
    ],
  },
  {
    id: "scene-2",
    sceneNumber: "Scene 2",
    title: "The First Night",
    timecode: "01:00–02:00",
    atmosphere: "hearth",
    synopsis:
      "The upstairs door is locked, the stopped wall clock ticks past 11:47, and a man's whisper echoes from the floor above.",
    heroImage: "/src/assets/images/cabin_staircase_clock_1797585273874.jpg",
    heroAlt:
      "Dimly lit wooden staircase leading up to a locked cabin door beside a vintage wall clock",
    heroCaption: "Locked upstairs door, stopped wall clock & faint hearth glow",
    propImage: "/src/assets/images/cabin_staircase_clock_1797585273874.jpg",
    propAlt: "Wall clock frozen at 11:47 beside the cabin stairs",
    propKicker: "Scene 2 Focal Point · 11:47 PM",
    propQuote: "You're not supposed to be here.",
    downloadFilename: "scene-2-the-first-night.wav",
    beats: [
      {
        id: "s2-beat-1",
        indexLabel: "01",
        title: "Locked Upstairs",
        speaker: "Narrator",
        text: `You laugh nervously.

Maybe it's some kind of joke.

The cabin has two floors, but the upstairs door is locked.

You try the handle once.

Nothing.

So you return to the fireplace.`,
        style:
          "Restrained nervous edge, grounded storyteller trying to brush off the warning calmly.",
        pauseAfter: true,
        whisper: false,
        weight: 0.18,
      },
      {
        id: "s2-beat-2",
        indexLabel: "02",
        title: "11:47 PM",
        speaker: "Narrator",
        text: `As the night gets colder, you notice something unusual.

The clock on the wall has stopped.

It's showing exactly 11:47.

You check your phone.

11:47 PM.

You look back at the clock.

Its second hand suddenly moves.

Tick.

Tick.

Tick.`,
        style:
          "Quiet creeping dread; slow, measured phrasing with crisp, deliberate silence separating each 'Tick.'",
        pauseAfter: true,
        whisper: false,
        weight: 0.24,
      },
      {
        id: "s2-beat-3",
        indexLabel: "03",
        title: "Three Slow Footsteps",
        speaker: "Narrator",
        text: `Then, without warning...

A loud bang comes from upstairs.

You freeze.

Another bang.

Then three slow footsteps.

You grab a fireplace poker and slowly approach the staircase.`,
        style:
          "Sudden tense hush without shouting; sharp contrast and heavy weighted pauses after each impact.",
        pauseAfter: false,
        whisper: false,
        weight: 0.18,
      },
      {
        id: "s2-beat-4",
        indexLabel: "04",
        title: "Calling Into the Dark",
        speaker: "Protagonist",
        text: `"Hello?"`,
        style: "Tentative, tight, cautious voice calling softly upstairs.",
        pauseAfter: true,
        whisper: false,
        weight: 0.08,
      },
      {
        id: "s2-beat-5",
        indexLabel: "05",
        title: "Heavy Silence",
        speaker: "Narrator",
        text: `No response.

You stand there for a few seconds.

Then you hear something that makes your stomach drop.

A voice.

A man's voice.

Whispering from upstairs:`,
        style:
          "Suffocating stillness; drop pitch slowly as dread settles in.",
        pauseAfter: false,
        whisper: false,
        weight: 0.16,
      },
      {
        id: "s2-beat-6",
        indexLabel: "06",
        title: "The Whisper Above",
        speaker: "OldMan",
        text: `"You're not supposed to be here."`,
        style: "Bone-chilling, dry, quiet whisper from behind a locked door.",
        pauseAfter: true,
        whisper: true,
        weight: 0.08,
      },
      {
        id: "s2-beat-7",
        indexLabel: "07",
        title: "Dead Still",
        speaker: "Narrator",
        text: `You immediately step backwards.

And then...

The footsteps stop.`,
        style: "Taut, hushed pause before 'The footsteps stop.'",
        pauseAfter: false,
        whisper: false,
        weight: 0.08,
      },
    ],
  },
  {
    id: "scene-3",
    sceneNumber: "Scene 3",
    title: "Something Is Missing",
    timecode: "02:00–03:00",
    atmosphere: "dawn",
    synopsis:
      "At dawn, every lock is untouched—yet your car keys are gone, and a photograph dated yesterday waits beneath your bedroom door.",
    heroImage: "/src/assets/images/scene_3_door_photo_1797585957360.jpg",
    heroAlt:
      "Small photograph resting on wooden floorboards beneath a closed cabin bedroom door at dawn",
    heroCaption: "Pale morning light across the hallway floorboards",
    propImage: "/src/assets/images/scene_3_door_photo_1797585957360.jpg",
    propAlt: "Photograph slipped under the locked bedroom door",
    propKicker: "Scene 3 Evidence · Dated Yesterday",
    propQuote: "You weren't even inside the cabin yesterday.",
    downloadFilename: "scene-3-something-is-missing.wav",
    beats: [
      {
        id: "s3-beat-1",
        indexLabel: "01",
        title: "Morning After",
        speaker: "Narrator",
        text: `You decide not to investigate.

Instead, you lock the front door and push a chair against it.

You spend the rest of the night sitting beside the fireplace.

Eventually, exhaustion takes over.

When you wake up the next morning, sunlight is coming through the windows.

For a moment, everything seems normal.`,
        style:
          "Tired, drained storytelling tone; brief deceptive relief at daylight.",
        pauseAfter: false,
        whisper: false,
        weight: 0.28,
      },
      {
        id: "s3-beat-2",
        indexLabel: "02",
        title: "Missing Keys",
        speaker: "Narrator",
        text: `Until you notice your backpack is missing.

You remember leaving it beside the sofa.

Now it's sitting on the dining table.

And something has been removed from it.

Your car keys.

You immediately check the front door.

Still locked.

The windows?

All closed.

Nobody could have entered.

You search the entire cabin.

Nothing.`,
        style:
          "Rising alertness, clipped short sentences emphasizing impossibility.",
        pauseAfter: true,
        whisper: false,
        weight: 0.36,
      },
      {
        id: "s3-beat-3",
        indexLabel: "03",
        title: "Underneath the Door",
        speaker: "Narrator",
        text: `Then you notice something underneath your bedroom door.

A small photograph.

You pick it up.

It's a picture of the cabin.

Taken from outside.

And standing in the window...

Is you.

But here's the problem.

The photograph is dated yesterday.

You weren't even inside the cabin yesterday.`,
        style:
          "Slow, eerie precision; pause cleanly before 'Is you.' and finish low and grave.",
        pauseAfter: false,
        whisper: false,
        weight: 0.36,
      },
    ],
  },
  {
    id: "scene-4",
    sceneNumber: "Scene 4",
    title: "The Radio Message",
    timecode: "03:00–04:00",
    atmosphere: "static",
    synopsis:
      "An emergency kitchen radio crackles to life with a warning: the cabin burned empty eleven years ago—and someone is watching from the stairs.",
    heroImage: "/src/assets/images/scene_4_emergency_radio_1797585957828.jpg",
    heroAlt:
      "Vintage emergency shortwave radio glowing faintly on a dark cabin counter with shadowy stairs behind",
    heroCaption: "Emergency frequency dial & darkened staircase behind",
    propImage: "/src/assets/images/scene_4_emergency_radio_1797585957828.jpg",
    propAlt: "Shortwave radio receiver on kitchen wood counter",
    propKicker: "Scene 4 Transmission · Emergency Band",
    propQuote: "Whatever you do, don't let him know you're awake.",
    downloadFilename: "scene-4-the-radio-message.wav",
    beats: [
      {
        id: "s4-beat-1",
        indexLabel: "01",
        title: "Finding Signal",
        speaker: "Narrator",
        text: `You need help.

You search the kitchen and find an old emergency radio.

After adjusting its frequency for several minutes, you finally hear a signal.

A man's voice comes through.`,
        style: "Focused, urgent narration setting up the transmission.",
        pauseAfter: false,
        whisper: false,
        weight: 0.14,
      },
      {
        id: "s4-beat-2",
        indexLabel: "02",
        title: "First Contact",
        speaker: "Radio",
        text: `"Is anyone there?"`,
        style: "Crackling, cautious shortwave operator voice.",
        pauseAfter: false,
        whisper: false,
        weight: 0.06,
      },
      {
        id: "s4-beat-3",
        indexLabel: "03",
        title: "Distress Call",
        speaker: "Protagonist",
        text: `"Yes! I'm trapped in a cabin in the northern forest. I need help."`,
        style: "Urgent, strained, pleading for rescue without screaming.",
        pauseAfter: true,
        whisper: false,
        weight: 0.1,
      },
      {
        id: "s4-beat-4",
        indexLabel: "04",
        title: "Which Cabin?",
        speaker: "Radio",
        text: `"Which cabin?"`,
        style: "Suddenly guarded, low and serious.",
        pauseAfter: false,
        whisper: false,
        weight: 0.06,
      },
      {
        id: "s4-beat-5",
        indexLabel: "05",
        title: "Dead Air",
        speaker: "Narrator",
        text: `There's silence.

You describe the location.

The radio goes completely quiet.

After a few seconds, the man speaks again.`,
        style: "Tense narrator beat bridging the heavy pause.",
        pauseAfter: true,
        whisper: false,
        weight: 0.1,
      },
      {
        id: "s4-beat-6",
        indexLabel: "06",
        title: "Abandoned Eleven Years",
        speaker: "Radio",
        text: `"Listen carefully. Leave that place immediately. That cabin has been abandoned for eleven years."`,
        style: "Grave, urgent, dead-serious warning.",
        pauseAfter: false,
        whisper: false,
        weight: 0.12,
      },
      {
        id: "s4-beat-7",
        indexLabel: "07",
        title: "Disbelief",
        speaker: "Protagonist",
        text: `"That's impossible. There's food, electricity, firewood..."`,
        style: "Shaken disbelief, trying to make sense of the room.",
        pauseAfter: false,
        whisper: false,
        weight: 0.08,
      },
      {
        id: "s4-beat-8",
        indexLabel: "08",
        title: "Previous Owner",
        speaker: "Radio",
        text: `"There's something you need to understand. Nobody has lived there since the previous owner disappeared."`,
        style: "Low, somber, pressing the truth urgently.",
        pauseAfter: true,
        whisper: false,
        weight: 0.12,
      },
      {
        id: "s4-beat-9",
        indexLabel: "09",
        title: "Final Warning",
        speaker: "Radio",
        text: `"Whatever you do, don't let him know you're awake."`,
        style: "Urgent hushed warning just before static cuts out.",
        pauseAfter: true,
        whisper: true,
        weight: 0.1,
      },
      {
        id: "s4-beat-10",
        indexLabel: "10",
        title: "At the Top of the Stairs",
        speaker: "Narrator",
        text: `Suddenly, the radio starts making a strange buzzing noise before the signal disappears.

You slowly turn towards the staircase.

Someone is standing at the top.

Watching you.`,
        style:
          "Chilling slow turn; hushed stillness on 'Someone is standing at the top. Watching you.'",
        pauseAfter: false,
        whisper: false,
        weight: 0.12,
      },
    ],
  },
  {
    id: "scene-5",
    sceneNumber: "Scene 5",
    title: "The Room Upstairs",
    timecode: "04:00–05:15",
    atmosphere: "dust",
    synopsis:
      "Inside the third upstairs door sits an office lined with decades of photographs of you—and an eleven-year-old journal predicting your every move.",
    heroImage: "/src/assets/images/scene_5_upstairs_office_1797585958422.jpg",
    heroAlt:
      "Dusty upstairs cabin office with a wall covered in cabin photographs, old newspapers, computer, and handwritten notebook",
    heroCaption: "The third door upstairs: photo archive & eleven-year notebook",
    propImage: "/src/assets/images/scene_5_upstairs_office_1797585958422.jpg",
    propAlt: "Open handwritten notebook amidst dusty cabin photographs",
    propKicker: "Scene 5 Discovery · Eleven Years Ago",
    propQuote: "He always reaches this room on the fifth day.",
    downloadFilename: "scene-5-the-room-upstairs.wav",
    beats: [
      {
        id: "s5-beat-1",
        indexLabel: "01",
        title: "Three Doors",
        speaker: "Narrator",
        text: `You grab the fireplace poker and start walking upstairs.

Every step makes the wooden staircase creak.

At the top, there's a narrow hallway.

Three doors.

The first room contains an old bed.

The second is empty.

But the third door is slightly open.

You push it.`,
        style:
          "Deliberate, tense ascent; slow pacing matching footsteps along a dark hallway.",
        pauseAfter: true,
        whisper: false,
        weight: 0.28,
      },
      {
        id: "s5-beat-2",
        indexLabel: "02",
        title: "The Wall of Photographs",
        speaker: "Narrator",
        text: `Inside, there's a small office.

Old newspapers are scattered everywhere.

A dusty computer sits on a desk.

And on the wall...

There are dozens of photographs.

All of them show the same cabin.

Different seasons.

Different years.

But there's something common in every photograph.

A person standing in the window.

You look closer.

It's you.

In every photograph.

Some pictures appear to be decades old.

Your hands start shaking.`,
        style:
          "Creeping awe and dread; measured cadence with quiet emphasis on 'It's you.'",
        pauseAfter: true,
        whisper: false,
        weight: 0.4,
      },
      {
        id: "s5-beat-3",
        indexLabel: "03",
        title: "The Eleven-Year Notebook",
        speaker: "Narrator",
        text: `Then you find a notebook.

The first page reads:

"Day 1. The new visitor has arrived."

You turn the page.

"Day 2. He has started noticing things."

Another page.

"Day 3. He heard the footsteps."

You check the date.

The notebook was written eleven years ago.

And the last page contains just one sentence:

"He always reaches this room on the fifth day."`,
        style:
          "Cold, quiet revelation; read the journal entries with flat eerie detachment, then hush on the final sentence.",
        pauseAfter: false,
        whisper: true,
        weight: 0.32,
      },
    ],
  },
  {
    id: "scene-6",
    sceneNumber: "Scene 6",
    title: "The Second Twist",
    timecode: "05:15–06:30",
    atmosphere: "crt",
    synopsis:
      "Your car has vanished into the forest, and a trail of footprints leads to a wooden shed with monitors showing tomorrow—and an older face in the doorway.",
    heroImage: "/src/assets/images/scene_6_shed_monitors_1797585958679.jpg",
    heroAlt:
      "Dark wooden shed containing glowing CRT security monitors showing empty cabin rooms while snow blows through the doorway",
    heroCaption: "Surveillance shed CRT feeds stamped with tomorrow's date",
    propImage: "/src/assets/images/scene_6_shed_monitors_1797585958679.jpg",
    propAlt: "Glowing security monitor showing the upstairs office",
    propKicker: "Scene 6 Reveal · Timestamp: Tomorrow",
    propQuote: "You're early this time.",
    downloadFilename: "scene-6-the-second-twist.wav",
    beats: [
      {
        id: "s6-beat-1",
        indexLabel: "01",
        title: "Vanished Car",
        speaker: "Narrator",
        text: `You hear a loud crash downstairs.

You run back to the living room.

The front door is wide open.

Snow is blowing inside.

Your backpack is sitting on the floor.

And beside it...

Your car keys.

You pick them up and rush outside.

But when you reach the place where you parked your car...

It's gone.

Not buried.

Not covered in snow.

Gone.`,
        style:
          "Heightened urgency settling into stunned emptiness on 'Gone.'",
        pauseAfter: true,
        whisper: false,
        weight: 0.32,
      },
      {
        id: "s6-beat-2",
        indexLabel: "02",
        title: "The Wooden Shed",
        speaker: "Narrator",
        text: `You look around.

There's nothing but trees.

Then you notice something strange.

Footprints.

A single trail of footprints leading away from the cabin.

You follow them.

After a few minutes, you discover a small wooden shed.

Inside, there's an old television, a chair, and a security monitor.`,
        style: "Slow, wind-chilled footsteps into eerie discovery.",
        pauseAfter: false,
        whisper: false,
        weight: 0.24,
      },
      {
        id: "s6-beat-3",
        indexLabel: "03",
        title: "Tomorrow's Feed",
        speaker: "Narrator",
        text: `The monitor shows different rooms inside the cabin.

The kitchen.

The bedroom.

The staircase.

And the living room.

You step closer.

One of the cameras shows the upstairs office.

You can see yourself standing there.

But the timestamp says tomorrow.

You move backwards.

The image on the screen doesn't.

Then a voice comes from behind you.`,
        style:
          "Disorienting psychological tension; deliberate pause before the voice behind.",
        pauseAfter: true,
        whisper: false,
        weight: 0.26,
      },
      {
        id: "s6-beat-4",
        indexLabel: "04",
        title: "Early This Time",
        speaker: "OldMan",
        text: `"You're early this time."`,
        style: "Calm, weary, quietly familiar male voice from behind.",
        pauseAfter: true,
        whisper: false,
        weight: 0.08,
      },
      {
        id: "s6-beat-5",
        indexLabel: "05",
        title: "A Familiar Face",
        speaker: "Narrator",
        text: `You turn around.

An old man is standing in the doorway.

He looks exactly like you.

Only much older.`,
        style: "Quiet stunned realization, slow and resonant.",
        pauseAfter: false,
        whisper: false,
        weight: 0.1,
      },
    ],
  },
  {
    id: "scene-7",
    sceneNumber: "Scene 7",
    title: "The Man Who Knows Everything",
    timecode: "06:30–07:45",
    atmosphere: "crt",
    synopsis:
      "The old man points to the security screen showing you still sitting by the fire—and wears the exact same watch, frozen at 11:47.",
    heroImage: "/src/assets/images/scene_6_shed_monitors_1797585958679.jpg",
    heroAlt:
      "Security monitor inside the wooden shed showing the cabin living room feed",
    heroCaption: "Live monitor feed of the living room fireplace & frozen watch",
    propImage: "/src/assets/images/cabin_staircase_clock_1797585273874.jpg",
    propAlt: "Time frozen at 11:47 inside the cabin",
    propKicker: "Scene 7 Clue · Broken Watch",
    propQuote: "Because you always forget.",
    downloadFilename: "scene-7-the-man-who-knows-everything.wav",
    beats: [
      {
        id: "s7-beat-1",
        indexLabel: "01",
        title: "Disappointment",
        speaker: "Narrator",
        text: `You cannot move.

The old man walks towards you.

He doesn't seem surprised to see you.

In fact, he looks disappointed.`,
        style: "Heavy stillness, slow deliberate storytelling.",
        pauseAfter: false,
        whisper: false,
        weight: 0.14,
      },
      {
        id: "s7-beat-2",
        indexLabel: "02",
        title: "Not Supposed to Find This",
        speaker: "OldMan",
        text: `"You weren't supposed to find this place yet. That's what you asked me the first time. Look at the cameras."`,
        style:
          "Weathered, calm, gentle sorrow; unhurried cadence as if reciting a memory.",
        pauseAfter: true,
        whisper: false,
        weight: 0.18,
      },
      {
        id: "s7-beat-3",
        indexLabel: "03",
        title: "On the Monitor",
        speaker: "Narrator",
        text: `You ask him who he is, and demand an explanation. He points towards the security monitor.

You turn around.

The screen now shows the living room.

There's someone sitting beside the fireplace.

Someone wearing your clothes.

Someone drinking coffee from your cup.

You recognize the person immediately.

It's you.`,
        style:
          "Building uncanny dread; quiet drop on 'It's you.'",
        pauseAfter: true,
        whisper: false,
        weight: 0.24,
      },
      {
        id: "s7-beat-4",
        indexLabel: "04",
        title: "The Cycle",
        speaker: "OldMan",
        text: `"Every time you enter this cabin, the same things happen. You hear the footsteps. You find the photographs. You discover the notebook. Then you come looking for me. Because you always forget."`,
        style:
          "Deeply sad, calm inevitability; pause lightly before 'Because you always forget.'",
        pauseAfter: true,
        whisper: false,
        weight: 0.26,
      },
      {
        id: "s7-beat-5",
        indexLabel: "05",
        title: "The Frozen Watch",
        speaker: "Narrator",
        text: `You ask him why, and look at him again.

And suddenly, you notice something.

The old man is wearing the exact same watch as you.

But his watch is broken.

The hands are frozen at 11:47.`,
        style: "Chilling precision, slow finality on 11:47.",
        pauseAfter: false,
        whisper: false,
        weight: 0.18,
      },
    ],
  },
  {
    id: "scene-8",
    sceneNumber: "Scene 8",
    title: "The Real Revelation",
    timecode: "07:45–09:00",
    atmosphere: "ash",
    synopsis:
      "The fire died eleven years ago. As the illusion dissolves into ash and cold, you look down at your own hands.",
    heroImage: "/src/assets/images/scene_8_cold_ash_cabin_1797585958657.jpg",
    heroAlt:
      "Abandoned ash-covered cabin interior with dead cold fireplace, expired jars, and dusty teacup",
    heroCaption: "The illusion breaks: cold ash, expired supplies, dead hearth",
    propImage: "/src/assets/images/scene_8_cold_ash_cabin_1797585958657.jpg",
    propAlt: "Dusty ceramic teacup beside charred logs in a dead fireplace",
    propKicker: "Scene 8 Truth · Eleven Years",
    propQuote: "You've been trying to leave for eleven years.",
    downloadFilename: "scene-8-the-real-revelation.wav",
    beats: [
      {
        id: "s8-beat-1",
        indexLabel: "01",
        title: "The Fire Eleven Years Ago",
        speaker: "Narrator",
        text: `The old man finally tells you the truth.

Eleven years ago, you came to this cabin during a snowstorm.

You were trying to escape something.

You had no intention of staying.

But that night, an accident happened.

The cabin caught fire.

You managed to escape.

But you never made it out of the forest.

The old man pauses.

Then he says:`,
        style:
          "Somber, grave, compassionate campfire tragedy; slow measured weight.",
        pauseAfter: true,
        whisper: false,
        weight: 0.34,
      },
      {
        id: "s8-beat-2",
        indexLabel: "02",
        title: "Remembering It",
        speaker: "OldMan",
        text: `"You're not visiting this cabin. You're remembering it."`,
        style: "Quiet, devastating clarity; gentle yet haunting.",
        pauseAfter: true,
        whisper: false,
        weight: 0.12,
      },
      {
        id: "s8-beat-3",
        indexLabel: "03",
        title: "Cold and Covered in Ash",
        speaker: "Narrator",
        text: `You look around.

The room starts to feel different.

The television flickers.

The walls seem darker.

You notice something you hadn't seen before.

The fireplace isn't burning anymore.

It's completely cold.

The food in the kitchen?

Expired.

The tea on the table?

Dusty.

The cabin was never warm.

It was never occupied.

And the old man...

Was never really there.

You look down at your hands.

They're covered in ash.`,
        style:
          "Hypnotic descent into cold reality; quiet rhythmic pauses as each detail turns to ash.",
        pauseAfter: true,
        whisper: false,
        weight: 0.4,
      },
      {
        id: "s8-beat-4",
        indexLabel: "04",
        title: "Trying to Leave",
        speaker: "OldMan",
        text: `"You've been trying to leave for eleven years."`,
        style: "Soft, sorrowful whisper fading into silence.",
        pauseAfter: true,
        whisper: true,
        weight: 0.08,
      },
      {
        id: "s8-beat-5",
        indexLabel: "05",
        title: "Silence",
        speaker: "Narrator",
        text: `Suddenly, everything goes silent.`,
        style: "Still, breathless quiet.",
        pauseAfter: false,
        whisper: false,
        weight: 0.06,
      },
    ],
  },
  {
    id: "scene-9",
    sceneNumber: "Scene 9",
    title: "The Final Twist",
    timecode: "09:00–10:00",
    atmosphere: "window",
    synopsis:
      "Outside in the snow, you peer through the glowing window at your younger self—shouting the warning that started it all.",
    heroImage: "/src/assets/images/scene_9_window_doppelganger_1797585959532.jpg",
    heroAlt:
      "Figure standing outside a snowy cabin at night watching a younger version of himself inside beside the fireplace",
    heroCaption: "Full circle outside the cabin window at 11:47",
    propImage: "/src/assets/images/scene_9_window_doppelganger_1797585959532.jpg",
    propAlt: "Standing outside the glowing window in the snow",
    propKicker: "Scene 9 Ending · Full Circle",
    propQuote: "Who was the person watching you through the cameras?",
    downloadFilename: "scene-9-the-final-twist.wav",
    beats: [
      {
        id: "s9-beat-1",
        indexLabel: "01",
        title: "Outside the Window",
        speaker: "Narrator",
        text: `You run towards the front door.

You open it.

And instead of the snowy forest...

You see the same cabin.

From the outside.

You are standing in front of its own window.

You look inside.

There's a young man sitting beside the fireplace.

Drinking coffee.

Reading a small piece of paper.

You recognize him.

It's you.

Eleven years younger.

You finally understand.

The old man wasn't trying to scare you.

He was trying to stop you from repeating the same mistake.

But before you can do anything...

The young man looks towards the window.

He notices you.`,
        style:
          "Emotional, breathless awe shifting into desperate urgency.",
        pauseAfter: false,
        whisper: false,
        weight: 0.36,
      },
      {
        id: "s9-beat-2",
        indexLabel: "02",
        title: "The Desperate Warning",
        speaker: "Protagonist",
        text: `"Don't go upstairs after midnight!"`,
        style: "Urgent, desperate warning shouted against glass without breaking voice.",
        pauseAfter: true,
        whisper: false,
        weight: 0.1,
      },
      {
        id: "s9-beat-3",
        indexLabel: "03",
        title: "The Clock Strikes 11:47",
        speaker: "Narrator",
        cueNote: "LONG PAUSE",
        text: `The young man smiles.

He thinks it's a joke.

Then he places the paper on the table.

And you watch him walk towards the staircase.

The clock on the wall begins ticking.

11:47.

You close your eyes.

Because you already know what happens next.

And somewhere inside the cabin...

A voice whispers:`,
        style:
          "Resigned, haunting inevitability; hold a long deliberate pause before 'And somewhere inside the cabin...'",
        pauseAfter: true,
        whisper: false,
        weight: 0.28,
      },
      {
        id: "s9-beat-4",
        indexLabel: "04",
        title: "The Loop Whisper",
        speaker: "OldMan",
        text: `"You're not supposed to be here."`,
        style: "Echoing, hollow whisper from inside the dark cabin.",
        pauseAfter: true,
        whisper: true,
        weight: 0.08,
      },
      {
        id: "s9-beat-5",
        indexLabel: "05",
        title: "The Unanswered Question",
        speaker: "Narrator",
        cueNote: "FADE TO BLACK",
        text: `But here's the question...

If the old man was trying to save you...

Who was the person watching you through the cameras?

And why does the story keep repeating?`,
        style:
          "Final campfire narrator hook—slow, chilling, lingering into darkness.",
        pauseAfter: false,
        whisper: false,
        weight: 0.18,
      },
    ],
  },
];

export const DEFAULT_SCENE_ID = "scene-1";
