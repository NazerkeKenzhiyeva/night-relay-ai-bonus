export const windows = [
  { x: 17, y: 56, note: 261.63, scene: "spark" },
  { x: 39, y: 47, note: 329.63, scene: "cat", moment: "A cat jumps onto the windowsill." },
  { x: 57, y: 30, note: 392, scene: "cup", moment: "The corner cafe pours its first cup." },
  { x: 75, y: 45, note: 440, scene: "record", moment: "Someone puts on their favourite record." },
  { x: 89, y: 63, note: 523.25, scene: "plant" },
];

export const rhythms = [
  { title: "A steady start", hint: "Follow the spark to the outlined window.", track: [[0, 0], [1450, 1]] },
  { title: "Wait for the cat", hint: "The spark pauses on the sill, then makes a long jump.", track: [[0, 0], [620, 0], [820, .18], [1510, 1]] },
  { title: "The cafe's double beat", hint: "Watch for two quick bursts with a pause in between.", track: [[0, 0], [400, .52], [730, .52], [1120, 1]], beats: [0, 730] },
  { title: "Catch the downbeat", hint: "Three little beats, then the final hop.", track: [[0, 0], [330, .22], [660, .45], [990, .68], [1320, 1]], beats: [0, 330, 660, 990] },
];

export const catchWindow = 210;
export const perfectWindow = 85;

export function flightPosition(track, elapsed) {
  const time = Math.max(0, Math.min(elapsed, track.at(-1)[0]));
  const next = track.findIndex(([end], index) => index > 0 && end >= time);
  const [start, from] = track[next - 1];
  const [end, to] = track[next];
  return from + (to - from) * (time - start) / (end - start);
}
