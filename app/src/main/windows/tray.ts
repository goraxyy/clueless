// Menu-bar (macOS) / system-tray (Windows) icon. Clueless runs in the background (no dock icon on
// macOS, which is what lets it float over full-screen apps), so this is where you open the tutor
// panel or the island, and quit.
import { Menu, nativeImage, Tray } from 'electron'
import type { Hotkeys } from '../../shared/contracts'
import { MAC1X, MAC2X, WIN } from './trayIcons'

export interface TrayActions {
  openMain(): void
  ask(): void
  selectArea(): void
  toggle(): void
  toggleIsland(): void
  quit(): void
}

export interface TrayMenu {
  tray: Tray
  /** Show the student's shortcuts next to the menu items (none when unset). */
  setHotkeys(hotkeys: Hotkeys): void
}

export function createTray(actions: TrayActions): TrayMenu {
  let icon
  if (process.platform === 'darwin') {
    icon = nativeImage.createFromDataURL(MAC1X)
    icon.addRepresentation({ scaleFactor: 2, dataURL: MAC2X })
    icon.setTemplateImage(true) // macOS colors it to match the menu bar
  } else {
    icon = nativeImage.createFromDataURL(WIN)
  }

  const tray = new Tray(icon)
  tray.setToolTip('Clueless')
  const setHotkeys = (hotkeys: Hotkeys): void => {
    // An unset shortcut has no accelerator on its menu item. The menu's accelerators are only labels:
    // the shortcuts themselves are registered globally.
    const key = (accelerator: string): { accelerator?: string; registerAccelerator: false } =>
      accelerator ? { accelerator, registerAccelerator: false } : { registerAccelerator: false }
    tray.setContextMenu(
      Menu.buildFromTemplate([
        { label: 'Open Clueless', click: actions.openMain },
        { type: 'separator' },
        { label: 'Read my screen', ...key(hotkeys.ask), click: actions.ask },
        { label: 'Select just the problem', ...key(hotkeys.area), click: actions.selectArea },
        { label: 'Show / hide the panel', click: actions.toggle },
        { type: 'separator' },
        { label: 'Show / hide the island', ...key(hotkeys.island), click: actions.toggleIsland },
        { type: 'separator' },
        { label: 'Quit Clueless', role: 'quit', click: actions.quit }
      ])
    )
  }
  setHotkeys({ ask: '', area: '', voice: '', island: '' })
  // Windows: a left click toggles the panel (the menu is on right click).
  if (process.platform === 'win32') tray.on('click', actions.toggle)
  return { tray, setHotkeys }
}
