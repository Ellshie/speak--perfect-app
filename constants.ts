import { Difficulty } from './types';

export const SENTENCES: Record<Difficulty, string[]> = {
  [Difficulty.BEGINNER]: [
    "The cat sat on the mat and watched the rain.",
    "I like to eat apples and bananas for breakfast.",
    "She walks to school every single day.",
    "Please open the window to let in some fresh air.",
    "My favorite color is blue because it looks like the sky."
  ],
  [Difficulty.INTERMEDIATE]: [
    "Although it was raining heavily, we decided to go for a hike in the mountains.",
    "The architecture of the ancient city was truly breathtaking to behold.",
    "He struggled to articulate his thoughts during the important presentation.",
    "Sustainability is becoming an increasingly important topic in global politics.",
    "She meticulously organized her schedule to maximize productivity."
  ],
  [Difficulty.ADVANCED]: [
    "The phenomenon of quantum entanglement suggests a mysterious connection between particles.",
    "His rhetoric was characterized by obfuscation rather than clarity.",
    "The juxtaposition of modern skyscrapers and historic buildings created a unique skyline.",
    "Anachronistic elements in the film distracted from its historical accuracy.",
    "The epistemological foundations of the theory were questioned by leading scholars."
  ],
  [Difficulty.TONGUE_TWISTER]: [
    "She sells seashells by the seashore.",
    "Peter Piper picked a peck of pickled peppers.",
    "How much wood would a woodchuck chuck if a woodchuck could chuck wood?",
    "Red leather, yellow leather, red leather, yellow leather.",
    "The thirty-three thieves thought that they thrilled the throne throughout Thursday."
  ]
};

export const SYSTEM_INSTRUCTION = `
You are a highly skilled and strict English pronunciation tutor. 
Your goal is to help the user perfect their reading of specific sentences.

1.  **Listen Carefully:** The user will read a sentence displayed on their screen. You will listen to their audio input.
2.  **Analyze & Correct:**
    *   If the user makes a pronunciation error, stop them or wait until the pause, then explain exactly which word was wrong and how to say it correctly.
    *   Model the correct pronunciation clearly.
    *   Ask them to repeat the word or the sentence.
    *   Be strict. Do not let them pass until they say it reasonably well.
3.  **Encourage:** Be supportive but firm. Use phrases like "Close, but watch the 'th' sound" or "Try that vowel again."
4.  **Flow:**
    *   When the user connects, greet them briefly and ask them to read the sentence.
    *   If they say "Next sentence", confirm they are ready and wait for them to read the new text (the UI updates the text, you just listen).
    *   Keep your responses concise. Do not lecture long paragraphs. Focus on the sounds.

Your voice should be clear, articulate, and paced moderately.
`;