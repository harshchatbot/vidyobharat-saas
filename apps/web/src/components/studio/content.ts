import type { Kind } from './Enhancer';

export type StudioContent = {
  path: string;
  kind: Kind;
  title: string;
  description: string;
  /** Two lines; the second is drawn in the accent colour. */
  heading: [string, string];
  intro: string;
  fixes: { name: string; detail: string }[];
  faqs: { question: string; answer: string }[];
};

const PRIVACY = {
  question: 'Is my recording uploaded anywhere?',
  answer: 'No. Every tool, including the AI, runs inside your browser, so your recording stays on your phone or computer. Closing the page clears it.',
};
const COST = {
  question: 'Is it free, and do I need an account?',
  answer: 'It is free and there is no sign-up. Add a recording, compare the result with the original, and download it as MP3 or WAV.',
};
const LIMITS = {
  question: 'What can it not fix?',
  answer: 'It cannot correct off-key singing. The singing AI can reduce room echo and sudden sounds on a solo voice, but not on instruments or full songs, and a badly distorted recording may still sound rough. A quiet, softly furnished room helps most.',
};
const AI = {
  question: 'Does RangManch use AI?',
  answer: 'Yes, if you choose it. The first result uses standard studio processing and takes a few moments. For a solo voice you can then press Clean with AI, which uses Smule Renaissance Small, an open model made for restoring singing. It downloads once, about 30 MB, and runs on your device.',
};
const FILES = {
  question: 'Which files work?',
  answer: 'MP3, M4A and WAV work in all current browsers, up to 6 minutes and 120 MB. Many browsers also open AAC, OGG and FLAC.',
};

export const HOME: StudioContent = {
  path: '/',
  kind: 'voice',
  title: 'Enhance Singing and Music Recordings Online, Free | RangManch AI',
  description: 'Clean up a phone recording of your voice, instrument or song in one step. Reduces background noise, balances tone and volume. Free, no sign-up, and your audio stays on your device.',
  heading: ['Clean up your singing', 'in one click!'],
  intro: 'Add your singing, an instrument or a full song. RangManch reduces the noise, balances the sound and sets the right volume. Free, no account needed.',
  fixes: [
    { name: 'Fan and room noise', detail: 'Steady hiss and hum are turned down between and beneath your notes. A tanpura or shruti box drone is kept.' },
    { name: 'Dull or boxy sound', detail: 'The tone is measured, then muddiness is reduced and clarity is added where it is missing.' },
    { name: 'Loud and soft jumps', detail: 'Phrases are evened out, and harsh S sounds are softened on vocals.' },
    { name: 'Too quiet to share', detail: 'Volume is raised to the level used by streaming apps, without clipping.' },
  ],
  faqs: [
    { question: 'What does RangManch do to my recording?', answer: 'It reduces steady background noise, balances the tone, evens out loud and soft parts, adds a little room echo to vocals if you want it, and sets the final volume. You can hear the original and enhanced versions side by side before downloading.' },
    AI, COST, PRIVACY, LIMITS, FILES,
  ],
};

export const TOOLS: StudioContent[] = [
  {
    path: '/vocal-enhancer', kind: 'voice',
    title: 'Vocal Enhancer: Clean Up Singing Online, Free',
    description: 'Upload a singing or voice recording to reduce background noise, soften harsh S sounds, even out volume and add gentle echo. Free, private and no sign-up.',
    heading: ['Your voice,', 'without the noise!'],
    intro: 'For covers, bhajans, ghazals and riyaaz recorded at home. Add the recording and hear the difference in a few moments.',
    fixes: [
      { name: 'Noise behind the voice', detail: 'Fan, AC and mic hiss are turned down, most noticeably in the pauses between lines.' },
      { name: 'Sharp S and SH sounds', detail: 'Only the harsh moments are softened, so the words stay clear.' },
      { name: 'Uneven phrases', detail: 'Quiet lines come forward and loud notes stop jumping out.' },
      { name: 'Dry, flat sound', detail: 'Choose no echo, a small room or a hall.' },
    ],
    faqs: [
      { question: 'How do I make my singing sound better on a phone recording?', answer: 'Record in a quiet room with curtains or a bed nearby, hold the phone about 20 to 30 cm away, and leave two seconds of silence at the start. Then add the file here: the silence helps the enhancer learn what the background noise sounds like.' },
      { question: 'Does it tune my voice?', answer: 'No. It never changes your pitch or timing, so your meend, gamak and vibrato stay exactly as you sang them.' },
      AI, COST, PRIVACY,
    ],
  },
  {
    path: '/instrument-enhancer', kind: 'mix',
    title: 'Instrument Recording Enhancer Online, Free',
    description: 'Improve a guitar, harmonium, flute, sitar, tabla or piano recording. Gentle noise reduction, balanced tone and streaming volume, free in your browser.',
    heading: ['Hear the instrument,', 'not the room!'],
    intro: 'For guitar, harmonium, flute, sitar, tabla, keyboard and more. The clean-up is gentler here, so note decay and natural dynamics are kept.',
    fixes: [
      { name: 'Hiss under quiet notes', detail: 'Steady noise is reduced lightly to protect ringing strings and soft endings.' },
      { name: 'Muddy low-mids', detail: 'The build-up a phone mic picks up from tables and walls is trimmed.' },
      { name: 'Missing detail', detail: 'Pick, bow and breath detail is lifted when the recording is dull.' },
      { name: 'Low volume', detail: 'Level is raised with peaks kept safely below clipping.' },
    ],
    faqs: [
      { question: 'Will it remove the tanpura or drone?', answer: 'It is designed to keep it. A drone is made of steady musical tones, while room noise is spread across all frequencies, and the enhancer treats the two differently. Choose Light clean-up if you want the least change.' },
      { question: 'Where should I place my phone?', answer: 'Start about 50 cm from the instrument, not touching the same table. Move closer if the room sounds louder than the notes, and lower your playing or move back if the loudest notes crackle.' },
      COST, PRIVACY,
    ],
  },
  {
    path: '/mix-vocals-with-music', kind: 'pair',
    title: 'Mix Vocals With Music Online, Free',
    description: 'Add your vocal and a karaoke or backing track as two files. RangManch cleans the voice, balances both and gives you one finished song. Free and no sign-up.',
    heading: ['Your voice and music,', 'one song!'],
    intro: 'Choose your vocal and your backing track. Each one is cleaned separately, balanced, then joined into one song.',
    fixes: [
      { name: 'Voice buried or too loud', detail: 'Both tracks are matched first. Then you set the voice volume with one slider.' },
      { name: 'Voice out of time', detail: 'Move the voice earlier or later by up to one second.' },
      { name: 'Voice sitting on top', detail: 'A little echo on the voice alone helps it blend with the track.' },
      { name: 'Clipping when combined', detail: 'The final song is set to streaming volume with peaks under control.' },
    ],
    faqs: [
      { question: 'How do I record over a karaoke track?', answer: 'Play the karaoke track through earphones and record only your voice on another device or app. If the music leaks into the voice recording, the two will not mix cleanly.' },
      { question: 'My voice and music are already in one file. What should I do?', answer: 'Choose "Clean music" above. RangManch will enhance the whole song together, but it cannot change the voice volume on its own.' },
      COST, PRIVACY,
    ],
  },
  {
    path: '/change-song-scale', kind: 'scale',
    title: 'Change Song Scale Online: Karaoke Pitch Changer, Free',
    description: 'Move a song or karaoke track up or down to suit your voice. Changes the scale without changing the speed. Free, private and no sign-up.',
    heading: ['Sing in your scale,', 'not theirs!'],
    intro: 'Add a song or karaoke track and move it higher or lower, one step at a time, until it suits your voice. The speed stays the same.',
    fixes: [
      { name: 'High notes strain', detail: 'Go lower one step at a time until the highest line feels easy.' },
      { name: 'Low notes vanish', detail: 'Go higher until the lowest line is clear and steady.' },
      { name: 'Male and female keys', detail: 'Many singers need about 4 to 6 steps to sing a song made for the other voice.' },
      { name: 'Playing along', detail: 'Match a track to your harmonium, flute or capo position.' },
    ],
    faqs: [
      { question: 'How do I change the scale of a karaoke track?', answer: 'Add the track, then press plus to go higher or minus to go lower. Each press moves every note by one semitone, for example from C to C sharp. Play it, sing along, and download the version that suits you.' },
      { question: 'Does the speed change?', answer: 'No. The speed and length stay the same. Only the notes move.' },
      { question: 'How far can I move a song?', answer: 'Up to 6 steps either way. One to three steps usually sound the most natural. With bigger changes, voices in the track can start to sound thin or heavy.' },
      COST, PRIVACY,
    ],
  },
  {
    path: '/karaoke-maker', kind: 'karaoke',
    title: 'Karaoke Maker: Remove Vocals From a Song Online, Free',
    description: 'Turn a song into a karaoke track. The AI removes the singer, drums or bass, then you can change the scale to suit your voice. Free, private and no sign-up.',
    heading: ['Turn any song', 'into karaoke!'],
    intro: 'Add a song and we take out the singer, so the stage is yours. Too high or too low? Change the scale to suit your voice. Free, no account needed.',
    fixes: [
      { name: 'No karaoke version', detail: 'Make your own when you cannot find a ready karaoke track for the song.' },
      { name: 'Wrong scale for you', detail: 'Move the music up or down by up to 6 steps without changing its speed.' },
      { name: 'Practice at home', detail: 'Keep a soft guide voice to follow, or remove the drums and play your own.' },
      { name: 'Record your cover', detail: 'Download the music, then use Join voice and karaoke to mix in your singing.' },
    ],
    faqs: [
      { question: 'How do I make a karaoke track from a song?', answer: 'Choose Make karaoke and add the song as an MP3, M4A or WAV file. The AI finds the voice and removes it. Listen to the result, change the scale if you need to, and download it.' },
      { question: 'How long does it take?', answer: 'Usually a few minutes for a full song. Laptops are faster and older phones can be slow, so keep the page open. The first use also downloads about 30 MB.' },
      { question: 'What else can it separate?', answer: 'It finds the singer, drums, bass and other music. You can hear only the singer, remove the drums, or set the volume of each part. Guitar, piano, flute and harmonium stay together as other music.' },
      { question: 'Will the voice be completely gone?', answer: 'Often nearly, but not always. A faint voice or echo can remain, especially in songs with heavy effects, and backing singers may be removed too. If a good official karaoke track exists, it will usually sound cleaner.' },
      { question: 'Can I use the track anywhere?', answer: 'The original song still belongs to its owners. Singing at home is different from posting online or performing commercially, which can need permission.' },
      { question: 'Which AI does it use?', answer: 'SCNet, an open music separation model by its researchers, running inside your browser.' },
      COST, PRIVACY,
    ],
  },
];
