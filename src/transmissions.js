export const band = { min: 88, max: 108, step: 0.1 };

export const transmissions = [
  {
    id: "rain", title: "Borrowed rain", time: "00:14", frequency: 92.4, start: 89.8, decoys: [95.1, 105.9],
    voice: "Municipal Weather Desk · tomorrow",
    message: "The rain is falling upward again. The reservoir is nearly full. Send the spare clouds somewhere with empty gutters and no roof.",
    question: "Where should the spare clouds go?",
    replies: ["The covered market", "The open-air skate park", "The flooded underpass"],
    correct: 1, outcome: "The skate park catches the rain. By morning, the bowl is a swimming pool.",
  },
  {
    id: "tram", title: "The last tram", time: "01:28", frequency: 102.7, start: 106.4, decoys: [90.6, 97.4],
    voice: "Tram 06 · tomorrow",
    message: "We're carrying a carriage full of sleeping passengers. The station clock is stuck at 08:00 and rings on the hour. We need a route with no bell and tracks still connected.",
    question: "Which track do you clear for Tram 06?",
    replies: ["Clock Square · connected", "Museum Siding · disconnected", "Canal Loop · connected and silent"],
    correct: 2, outcome: "Tram 06 takes the canal loop. The passengers sleep until the sun comes up.",
  },
  {
    id: "pigeons", title: "Pigeon forecast", time: "02:36", frequency: 97.8, start: 94.2, decoys: [90.1, 105.4],
    voice: "Rooftop Couriers · tomorrow",
    message: "Our pigeons are delivering a thunderstorm in twelve envelopes. The paper must stay dry, and the birds only land above the third floor.",
    question: "Where should the couriers leave the envelopes?",
    replies: ["Fifth-floor balcony · under an awning", "Eighth-floor rooftop · uncovered", "Second-floor mailroom · indoors"],
    correct: 0, outcome: "The dry envelopes arrive intact. The storm opens one letter at a time.",
  },
  {
    id: "sunrise", title: "A second sunrise", time: "03:52", frequency: 105.3, start: 101.8, decoys: [89.8, 95.6],
    voice: "Dawn Control · tomorrow",
    message: "We printed two sunrises. One has already started over the city. The spare must stay cold and dark, or every clock will jump forward twice.",
    question: "What should Dawn Control do with the spare?",
    replies: ["Roll it out over the harbour", "Seal it in the cold archive", "Hang it behind the current sunrise"],
    correct: 1, outcome: "The spare dawn stays in storage. Tomorrow arrives on schedule, just once.",
  },
];

export function getReception(channel, frequency) {
  const distance = Math.abs(channel.frequency - frequency);
  const peak = (offset, width) => Math.exp(-((offset / width) ** 2));
  const carrier = peak(distance, 2.9);
  const interference = Math.max(...channel.decoys.map((decoy) => peak(Math.abs(decoy - frequency), 1.2))) * 0.27;
  const locked = distance < 0.16;
  return { strength: locked ? 100 : Math.min(99, Math.round(Math.max(carrier, interference, 0.04) * 100)), locked };
}
