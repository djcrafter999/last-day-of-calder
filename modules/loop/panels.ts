/**
 * Watches a panel for opening: the engine mounts a panel once, when the game
 * loads, and only shows and hides it after that. Call the result every frame;
 * `opened` runs once each time the panel goes from closed to open.
 */
export const onPanelOpen = (panel: { readonly isOpen: boolean }, opened: () => void): (() => void) => {
  let was = panel.isOpen;
  return () => {
    const is = panel.isOpen;
    if (is && !was) opened();
    was = is;
  };
};
