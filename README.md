# Terran Legacy Classic: local clone

Terran Legacy Classic was a browser RPG by NetNexus, set in the StarCraft
universe. The game is still online but abandoned: nobody administers it and
almost nobody plays. This project preserves it as a local, single-player
clone that runs by opening index.html, with no server needed.

The clone is not a guess at how the game works. A browser userscript records
every page of the live game while it is played, and an analyzer turns those
logs into measured rules: damage ranges, armor and shields, power hits, enemy
lists and rewards per rank, shop prices, find rates and messages. Each clone
version is checked against the latest data.

## What's here

- clone/   the playable clone (HTML and JavaScript, no dependencies). See clone/README.txt for the change history.
- bot/     the recorder and autoplayer userscript used to gather data, and a Tampermonkey loader for it
- tools/   the log analyzer (tl_analyze.py) and the check-in scripts
- logs/    summaries of each data-gathering session

## Play the clone

Download the repository and open `clone/index.html` in a browser.

## Status

Mechanics are verified from Recruit through Specialist. Higher ranks are
added as the recorded character reaches them.

This is a fan preservation project and is not affiliated with NetNexus or
Blizzard Entertainment.

## License

The MIT license in this repository covers the project's own code. The game's
images, text, names and the xenotron font belong to their respective owners
and are included only so the clone looks and reads like the original.
