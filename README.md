# record

a simple niri record tools

## dependences

bun

```sh
sudo pacman -S bun
```

wf-recorder slurp zenity libnotify

```sh
sudo pacman -S wf-recorder slurp zenity libnotify
```

## niri shortcuts configuration(optional)

```sh
# ~/.config/niri/config.kdl

binds {
  Super+Shift+R hotkey-overlay-title="Screen Record" { spawn "sh" "-c" "/PATH/TO/record/index.ts"; }
}
```

## dms windowrules(optional)

```sh
window-rule {
    match app-id="^zenity$" title="^(录屏工具|音频设置)$"
    open-floating true
    min-width 400
    max-width 600
    min-height 400
    max-height 600
}
```
