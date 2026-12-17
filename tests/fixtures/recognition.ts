export const suggestedCells = [1, 2, 2, null, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];

export function completedRecognition(cells: (number | null)[] = suggestedCells) {
  return { status: "completed", output: [], output_text: JSON.stringify({ cells }) };
}

export const refusal = {
  status: "completed",
  output: [{ type: "message", content: [{ type: "refusal", refusal: "Provider diagnostic" }] }],
  output_text: "",
};
