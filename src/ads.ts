export async function watchRewarded(): Promise<boolean> {
  await new Promise((r) => setTimeout(r, 900));
  return true;
}
