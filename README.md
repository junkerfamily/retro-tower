# Retro Tower

Ten floors, ten original arcade games, one elevator. Win each floor to ride to the roof.

Play: https://junkerfamily.github.io/retro-tower/

Plain HTML, CSS and JavaScript with no build step. Run it locally with `python3 -m http.server 8517`.

- `js/core.js`: input, sound, pixel font, sprites, particles
- `js/floors-*.js`, `js/floor-10.js`: one entry per floor, plus the rooftop
- `js/main.js`: the elevator, menus, saving and main loop
