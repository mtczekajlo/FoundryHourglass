# Foundry Hourglass

![Latest Release Download Count](https://img.shields.io/github/downloads/octarines/foundryhourglass/latest/total?label=Downloads%20(Latest))
![Latest Release Download Count](https://img.shields.io/github/downloads/octarines/foundryhourglass/total?color=purple&label=Downloads%20%28Total%29)
![Hourglass Latest Version](https://img.shields.io/github/v/release/octarines/foundryhourglass?color=yellow&label=Latest%20Version)
![Forge Installs](https://img.shields.io/badge/dynamic/json?label=Forge%20Installs&query=package.installs&suffix=%25&url=https%3A%2F%2Fforge-vtt.com%2Fapi%2Fbazaar%2Fpackage%2Fhourglass&colorB=4aa94a)
![Foundry Verified Compatible Version](https://img.shields.io/badge/dynamic/json.svg?url=https%3A%2F%2Fraw.githubusercontent.com%2FOctarines%2FFoundryHourglass%2Fmain%2Fmodule.json&label=Foundry%20Version&query=$.compatibility.verified&colorB=orange)

Configurable animated graphical timers & round trackers for foundry VTT that can be shown by the GM to all players.

![Hourglass Timer][1]
![Flipdown Timer][6]

## Hourglass Options

To create a new hourglass, a Game Master may select the hourglass icon under the _Token Controls_. 

![Hourglass Menu][8]

This will open the options window for you to configure your hourglass.

![Hourglass Window][2]

+ **Timer Type** - The type of animated graphic to show to players. Options currently include "Hourglass" & "Flipdown Clock".
+ **Title** - The display name of the timer that will appear at the top left.
+ **Style** - The visual style of the timer graphic to be displayed.
+ **Size** - The display size of the timer window: Tiny, Small, Medium & Large.
+ **Duration Type** - Whether the timer should be an automatic (timed) or manual "on click" countdown.
+ **Duration (Seconds/Minutes)** - The time taken for the hourglass to complete.
+ **Sand Colour** - The hex value for the colour of the sand in the hourglass. Can be typed manually or selected using the colour picker.
+ **Display time as text?** - Indicates whether you wish to display the remaining time as a text overlay on the hourglass.
+ **End message** - Text to be displayed as an overlay on the hourglass after the duration has passed.
+ **End sound** - Sound to be played to all players after the duration has passed (more details below).
+ **Close after duration?** - Whether you wish the timer window to automatically close (for all users) after the duration has passed.
+ **Sync with Foundry pause?** - Whether the timer should pause/resume when you pause/resume your Foundry game session (e.g. with space bar)

## Usage

The _start hourglass_ button, once pressed, will cause a new hourglass window to appear on the screen of all players currently in the game session using the chosen options:

![Hourglass Timer Purple][3]

Once the duration has elapsed, the remaining time will dissapear and be replaced by the _end message_ (if one has been entered):

![Hourglass Timer Message][4]

An _end sound_ will also be played to all players (if one has been selected).

Players can move the hourglass around the screen while it is counting down. They do also have the option of closing it, though they should only do this once the duration has elapsed.

Once an hourglass has been created, the module will retain the "last used" settings for the duration of the session. This means that you can create subsequent hourglasses using the same settings without having to re-enter them.

Multiple hourglasses can be opened by a GM at one time, should you wish to track multiple events simultaneously.

## Manual "on click" control
Timers can be set to "manual" control by setting the Duration type to "Manual (user click)" in the hourglass options.

![Hourglass Timer Manual][7]

The manual timers feature a forward and backward button that, when clicked, will decrease and increase the remaining increments respectively. This could potentially be used by GMs to include manually controlled/incremented events or round tracking within their games. Both forward and back buttons are only visible to users with the GM role.

## Styles
As well as changing the sand colour, each timer has a range of different visual styles to choose from.

<table>
<tr>
<td>
<img src="https://raw.githubusercontent.com/Octarines/FoundryHourglass/main/demo/hourglass-custom-round.PNG"
     alt="Hourglass Timer Round Stone"/>
</td>
<td>
<img src="https://raw.githubusercontent.com/Octarines/FoundryHourglass/main/demo/hourglass-custom-square.PNG"
     alt="Hourglass Timer Round Stone"/>
</td>
</tr>
</table>
Each style has all of the same functionality and customisation options as the default.

A heartfelt thankyou to artist [Zael](https://foundryvtt.com/community/zael) for creating some fantastic alternative timer styles with a range of themes.

## Presets

Game Masters have the ability to save Hourglass Options as _Presets_. This will allow frequently used configurations to be quickly recalled and displayed.

![Hourglass Window Preset][5]

+ **Select Preset** - Presents a dropdown list of all previously saved Hourglasses. A GM can select a preset from this list to populate all options fields with data saved for that preset.
+ **Save New** - Will persist all currently entered options as a new Preset with a name matching the Title field.
+ **Update Selected** - Will update an existing selected Preset with currently entered options. If the title field has been changed, the name of the preset will also be updated. If no _Preset is selected from the dropdown, this button will be disabled_.
+ **Delete Selected** - Will delete an existing selected preset. _If no Preset is selected from the dropdown, this button will be disabled_.

## End Sound
Games masters can choose to play a sound at the end of the timer duration by selecting it from the "End Sound" dropdown in the options window.

![Hourglass Window Sounds][9]

Once selected, the sound can be previewed (in the GM's client only) by pressing the "Play" button on the right of the dropdown.

There are a range of pre-loaded sounds to choose from.
The GM may alternatively choose to add their own sound from a file by selecting "Select from audio file...". Once selected, the GM can use the file picker to select a previously uploaded audio file or upload a new one.

When an End Sound is selected, this sound will play in all clients where the timer window appears once the timer duration has elapsed. 

## Timer Controls
Once a timer has been created, the countdown & animation can be paused or restarted by use of the "Timer Controls" in the top right of the timer window.
The "Timer Control" buttons are only visible for users with GM role.

### Pausing
Pressing the "pause" button will have the effect of pausing the countdown for all players.

![Hourglass Timer Pause][10]

This will cause the animation to stop playing and for the words "(Paused)" to appear in the text area of the window. In the case where "Display time as text" has been selected, the "(Paused)" indicator will be appended to the remaining time.

![Hourglass Timer Resume][11]

To resume the countdown, the GM can simply press the "Resume" button (which has replaced the "Pause" button) in the top right of the window.

### Restarting
Pressing the "restart" button will have the effect of restarting the countdown and animation for all players. 

![Hourglass Timer Resume][12]

The timer can be restarted at any time, including after the duration is expired & when paused.

If a player has closed their timer window, the restart will also have the added effect of redisplaying it for them.

### Titles & Closing
Flipdown timers show the title entered on the Hourglass options screen in a row above the countdown. Timers created without a title simply leave that row empty.

These timers are rendered without Foundry's window chrome, so each one carries its own close button (the &times; at the top right of the timer). A GM closing a timer dismisses it for every player and drops it from the saved active timers; a player closing a timer dismisses only their own copy.

### Adjusting the Time
Flipdown style countdown timers also include a set of buttons for adding or removing time on the fly. These sit in a row above and a row below the timer graphic, with each row aligned under its rotor group.

The available adjustments are:

+ **Hours** - add or remove 8, 4 or 1 hour.
+ **Minutes** - add or remove 15, 5 or 1 minute.
+ **Seconds** - add or remove 30, 15 or 5 seconds.

The top row adds time and the bottom row removes time. Adjustments take effect immediately for every player, and are retained if the timer is restored after a browser refresh or when the GM restarts the game.

Adding time to a timer that has already expired will bring it back to life and resume the countdown. Removing time is clamped at zero, so a timer can never count backwards.

The adjust buttons are only displayed to users with GM role. They are also hidden for manual ("on click") timers, which are driven by the increment buttons rather than a countdown, and for the tiny timer size where there is not room for them.

### Choosing Where Timers Appear
Flipdown timers can be anchored either to the viewport or docked inside Foundry's sidebar columns. Change this under **Configure Game Settings → Modules → Hourglass → HUD Placement**:

+ **Fixed** - the legacy behaviour, pinned to the top right of the viewport.
+ **Docked — right sidebar column** - the timer is placed inside the sidebar column that holds the chat log.
+ **Docked — left sidebar column** - the timer is placed in the left sidebar column, above the player list.

Docked timers become part of the sidebar itself, so they scroll and reflow with it and move out of the way when the column is collapsed, rather than floating over the chat. This setting is per-user, and takes effect immediately for any timer that is already open.

### Synching with Foundry Pause
You may sometimes wish for your timers to only countdown while the game is "unpaused".

Maybe a villain’s ritual completes in 3 minutes or a cave will collapse on a party in 30 seconds, the timer should not advance while the GM looks up a rule or adjudicates a spell effct.

By checking the "Sync wiht Foundry pause" option in the timer options, the Pause and Resume buttons will no longer be displayed on the timer controls. Instead the timer will start and stop when the GM pauses or unpauses Foundry. This could include pressing the space bar or using a macro. The pause state of the timer will then match the current state of Foundry i.e. if the game is paused, the timer will be paused.

*NB, The space bar is also the default button for "submitting" a form in FoundryVTT. This means that if you press the space bar while the Hourglass options screen is selected, rather than pausing Foundry, it will instead start a new hourglass with current settings.*

![Hourglass Timer Resume][14]

## Timer Persistance
Starting with version 2.1.0 of Hourglass, the timers will now presist to the FoundryVTT game state. 

This means that:

+ Timers will persist through browser refresh for both players and GM.
+ Timers will persist when the GM closes the game. This means active timers will still be available when you resume play in a later session.
+ Timers will be loaded (and therefore visible) for players who were not in game when the timer was started.

## Closing the Timer
Closing a timer window as a user with GM role will also close that timer for all other players. 

Pressing the "close" button as a non-GM user will still only close the window for yourself. 

*NB, Should a player accidentally close the timer window, simply refreshing the page will re-load any active timers.*

## Macro Support
From version 1.9 the ability to show and start Hourglass timer windows from macros has been introduced. 

To access the new hourglass API, enter the following line as a **Script**:

`game.modules.get('hourglass').api`

The following methods are available:

+ **`showTimer(duration: number)`** - Displays and starts a default hourglass with the entered duration.
+ **`showTimerPreset(presetTitle: string, duration: number = null)`** - Displays and starts a previously saved preset timer with the matching title property. The duration for the preset timer can be overridden by entering a duration (in seconds) into the second optional parameter. For countdown timers, this property is set as the "duration seconds". For manual timers, this property is set as the "increments".
+ **`closeAllTimers()`** - Closes all open timers for all players.

As the Hourglass module is limited to use by GM and Assistant GM users, non-GM players will not have access to call these API methods.

### Example Usage:

![Hourglass Timer Resume][13]

## Popout!
The Popout! module is disabled for Hourglass Timer windows due to compatibility issues.

[1]: demo/hourglass-default.PNG
[2]: demo/hourglass-options.PNG
[3]: demo/hourglass-custom.PNG
[4]: demo/hourglass-custom-endmessage.PNG
[5]: demo/hourglass-options-presets.PNG
[6]: demo/flipdown.PNG
[7]: demo/hourglass-manual.PNG
[8]: demo/hourglass-menu.PNG
[9]: demo/hourglass-options-sound.PNG
[10]: demo/hourglass-pause.png
[11]: demo/hourglass-paused.png
[12]: demo/hourglass-restart.png
[13]: demo/hourglass-macro-examples.png
[14]: demo/hourglass-paused-sync.png